/**
 * Store-credit only E2E (G1 + G2).
 *
 * Runs the two credit cases that the full partner suite could not cover while
 * the test partner had a zero balance:
 *   G1  credit is refused / strips a referral discount (full price only)
 *   G2  a full-price order is paid entirely by store credit (no gateway step)
 *
 * Usage: node tests/partner-e2e/credit-only.mjs
 * Env: BASE_URL, PARTNER_EMAIL, PARTNER_PASSWORD, REF_CODE, SHOT_DIR
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const BASE = (process.env.BASE_URL || 'https://pepmake.com').replace(/[/]+$/, '');
const EMAIL = process.env.PARTNER_EMAIL || 'e2e.partner.mx071rlu@example.com';
const PASSWORD = process.env.PARTNER_PASSWORD || 'E2e-Partner-MX071RLU';
const REF = process.env.REF_CODE || 'E2EPAR36-E2E1RLU';
const SHOTS = path.resolve(process.env.SHOT_DIR || 'reports/partner-test/screens');
const RUN = Date.now().toString(36).toUpperCase();

fs.mkdirSync(SHOTS, { recursive: true });
const rows = [];
const record = (name, status, detail) => {
  rows.push({ name, status, detail });
  console.log(status.padEnd(8) + name + ' :: ' + detail);
};

async function passGate(page) {
  for (let i = 0; i < 4; i += 1) {
    const enter = page.getByRole('button', { name: /21 or older/i }).first();
    if (!(await enter.count())) { await page.waitForTimeout(600); if (!(await enter.count())) return; }
    if (await enter.isVisible().catch(() => false)) {
      await enter.click({ force: true }).catch(() => {});
      await page.waitForTimeout(800);
    } else await page.waitForTimeout(500);
  }
}

async function gotoPage(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await passGate(page);
  await page.waitForTimeout(400);
}

async function addToCart(page) {
  await gotoPage(page, BASE + '/products');
  const add = page.getByRole('button', { name: /add to cart/i }).first();
  if (!(await add.count())) throw new Error('no Add to Cart button on /products');
  await add.click();
  await page.waitForTimeout(900);
}

async function fillCheckout(page) {
  await page.fill('#co-name', 'E2E Credit ' + RUN, { timeout: 15000 });
  await page.fill('#co-email', 'e2e.credit.' + RUN.toLowerCase() + '@example.com');
  await page.fill('#co-phone', '+1 555 010 4455');
  await page.fill('#co-address', '350 5th Ave');
  await page.fill('#co-postal', '10118');
  const country = page.locator('input[autocomplete="country-name"]').first();
  await country.click();
  await country.fill('United States');
  await page.waitForTimeout(400);
  await page.getByRole('option', { name: /United States/i }).first().click();
  await page.waitForTimeout(800);
}

async function submitOrder(page) {
  await fillCheckout(page);
  const ruo = page.getByRole('checkbox').first();
  if (await ruo.count() && await ruo.isVisible().catch(() => false)) {
    // Never touch the credit checkbox: it is the first checkbox we want to keep on.
    const isCredit = await ruo.getAttribute('id');
    if (isCredit !== 'apply-credit-cb') await ruo.check({ force: true }).catch(() => {});
  }
  let captured = null;
  const handler = async (res) => {
    if (!res.url().includes('/api/checkout/submit') || res.request().method() !== 'POST') return;
    try { captured = { status: res.status(), data: await res.json() }; } catch { captured = { status: res.status(), data: {} }; }
  };
  page.on('response', handler);
  await page.getByRole('button', { name: /^continue$/i }).last().click();
  for (let i = 0; i < 30 && !captured; i += 1) {
    await page.waitForTimeout(1000);
    const yes = page.getByRole('button', { name: /yes.*pay with crypto/i }).first();
    if ((await yes.count()) && await yes.isVisible().catch(() => false)) await yes.click().catch(() => {});
  }
  page.off('response', handler);
  if (!captured) throw new Error('POST /api/checkout/submit did not complete');
  return captured;
}

function d1One(sql) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const run = spawnSync('npx wrangler d1 execute pepmake-db --remote --json --command ' + JSON.stringify(sql), { shell: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    const out = (run.stdout || '') + (run.stderr || '');
    const start = out.indexOf('[');
    if (start >= 0) {
      try {
        const parsed = JSON.parse(out.slice(start));
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        if (first && first.success !== false) return (first.results || [])[0] || null;
      } catch { /* retry */ }
    }
    if (attempt < 4) {
      const until = Date.now() + 4000 * attempt;
      while (Date.now() < until) { /* wait out the tunnel */ }
    }
  }
  return null;
}

const browser = await chromium.launch({ headless: true });const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
const page = await ctx.newPage();
page.setDefaultTimeout(25000);
page.setDefaultNavigationTimeout(45000);

try {
  // ---- login as the test partner -------------------------------------------
  let token = process.env.PARTNER_TOKEN || '';
  if (token) {
    await gotoPage(page, BASE + '/');
    await page.evaluate(({ t, email }) => {
      localStorage.setItem('pepmake_partner_session', t);
      localStorage.setItem('pepmake_partner_code', email);
    }, { t: token, email: process.env.PARTNER_CODE || 'E2EPAR36' });
    record('credit pre-step: partner session injected', 'PASS', 'token ' + token.slice(0, 8) + '…');
  } else {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await gotoPage(page, BASE + '/partner');
      await page.locator('input[type="email"]').first().fill(EMAIL);
      await page.locator('input[type="password"]').first().fill(PASSWORD);
      await page.getByRole('button', { name: /log ?in|sign ?in/i }).first().click();
      await page.waitForTimeout(2500);
      token = await page.evaluate(() => localStorage.getItem('pepmake_partner_session'));
      if (token && token.startsWith('psk_')) break;
      if (attempt === 1) await page.waitForTimeout(60000); // ride out the login rate limit
    }
    if (!token || !token.startsWith('psk_')) throw new Error('partner session missing after login');
    record('credit pre-step: partner logs in to the portal', 'PASS', 'session ' + token.slice(0, 8) + '…');
  }

  // ---- G1: referral discount present, credit strips it ---------------------
  try {
    await gotoPage(page, BASE + '/products?ref=' + REF);
    await page.getByRole('button', { name: /add to cart/i }).first().click();
    await page.waitForTimeout(900);
    await gotoPage(page, BASE + '/checkout');
    await page.waitForSelector('#co-email', { timeout: 20000 });
    await page.waitForTimeout(2000);
    const box = page.locator('#apply-credit-cb');
    if (!(await box.count())) throw new Error('no store-credit checkbox rendered');
    if (await box.isDisabled()) throw new Error('credit checkbox is disabled (balance still reads 0)');
    const before = await page.locator('body').innerText();
    const promoBefore = await page.inputValue('#co-promo');
    const promoRowBefore = /Promo Discount/i.test(before);
    await box.check({ force: true });
    await page.waitForTimeout(800);
    const promoAfter = await page.inputValue('#co-promo');
    const after = await page.locator('body').innerText();
    const refAfter = await page.evaluate(() => localStorage.getItem('pepmake_ref'));
    const strippedHint = /promo code and referral link removed|full-price/i.test(after);
    const promoRowAfter = /Promo Discount/i.test(after);
    const creditRow = /Store Credit Applied/i.test(after);
    const totalAfter = (after.replace(/\s+/g, ' ').match(/Total Price:? *\$([0-9.,]+)/i) || [])[1];
    await page.screenshot({ path: path.join(SHOTS, '30-g1-credit-strips-referral.png'), fullPage: false });
    if (promoAfter) throw new Error('promo field still holds "' + promoAfter + '" after selecting credit');
    if (!strippedHint) throw new Error('no "code removed" explanation after selecting credit');
    if (promoRowAfter) throw new Error('promo discount row still present after selecting credit');
    record('G1 credit is refused on a discounted order (code + link stripped, discount removed)', 'PASS',
      'promoBefore="' + promoBefore + '" promoRowBefore=' + promoRowBefore + ' → promoAfter="" promoRowAfter=' + promoRowAfter
      + ' pepmake_ref=' + refAfter + ' totalAfter=' + totalAfter + ' creditRow=' + creditRow);
  } catch (err) {
    await page.screenshot({ path: path.join(SHOTS, '30-g1-failed.png') }).catch(() => {});
    record('G1 credit is refused on a discounted order', 'FAIL', err.message.slice(0, 260));
  }

  // ---- G2: full-price order paid entirely by credit -----------------------
  try {
    await page.evaluate(() => localStorage.removeItem('pepmake_ref'));
    await addToCart(page);
    await gotoPage(page, BASE + '/checkout');
    await page.waitForSelector('#co-email', { timeout: 20000 });
    await page.waitForTimeout(2000);
    const box = page.locator('#apply-credit-cb');
    if (!(await box.count())) throw new Error('no credit checkbox: partner balance not recognised');
    await box.check({ force: true });
    await page.waitForTimeout(600);
    const label = await page.locator('label[for="apply-credit-cb"]').innerText();
    const totals = await page.evaluate(() => {
      const t = document.body.innerText.replace(/\s+/g, ' ');
      const text = (re) => { const m = t.match(re); return m ? Number(m[1].replace(/,/g, '')) : null; };
      const balance = (t.match(/Offset with Store Credit[^$]*\$([0-9.,]+)/i) || [])[1];
      return {
        total: text(/Total Price:? *\$([0-9.,]+)/i),
        credit: text(/Store Credit Applied:? *-\$([0-9.,]+)/i),
        shipping: text(/Shipping[^$]*\$([0-9.,]+)/i),
        goods: text(/(?:Subtotal|Merchandise)[^$]*\$([0-9.,]+)/i),
        balance: balance ? Number(balance.replace(/,/g, '')) : null,
      };
    });
    await page.screenshot({ path: path.join(SHOTS, '31-g2-credit-order-summary.png'), fullPage: false });
    const { status, data } = await submitOrder(page);
    await page.screenshot({ path: path.join(SHOTS, '32-g2-credit-order-submitted.png'), fullPage: false }).catch(() => {});
    if (status === 401) throw new Error('401 partner session token not accepted for credit');
    if (status !== 200) throw new Error('submit status ' + status + ' ' + JSON.stringify(data).slice(0, 200));
    // Ground truth comes from D1, not from scraping the page text.
    const facts = d1One("SELECT subtotal, shipping_fee, credit_offset, final_total, payment_status FROM orders WHERE order_number='" + data.orderNumber + "'");
    if (!facts) throw new Error('order ' + data.orderNumber + ' not readable in D1');
    const goods = Number(facts.subtotal);
    const shipping = Number(facts.shipping_fee);
    const credit = Number(facts.credit_offset);
    const finalTotal = Number(facts.final_total);
    if (shipping <= 0) throw new Error('shipping_fee is 0, the case proves nothing');
    if (credit > goods + 0.01) throw new Error('credit ' + credit + ' exceeded goods subtotal ' + goods + ' — shipping was offset too');
    if (Math.abs(finalTotal - (goods + shipping - credit)) > 0.01) throw new Error('final_total ' + finalTotal + ' != goods+shipping-credit ' + (goods + shipping - credit));
    if (Math.abs(finalTotal - shipping) > 0.01 && Math.abs(credit - goods) > 0.01) {
      throw new Error('neither full goods credit nor shipping-only total: goods=' + goods + ' shipping=' + shipping + ' credit=' + credit + ' final=' + finalTotal);
    }
    if (!data.payLink) throw new Error('no payLink: shipping should still be payable (finalTotal ' + finalTotal + ')');
    record('G2 store credit offsets goods only, shipping stays payable', 'PASS',
      'order ' + data.orderNumber + ' goods=' + goods + ' shipping=' + shipping + ' creditApplied=' + credit
      + ' finalTotal=' + finalTotal + ' payLink=' + data.payLink);
  } catch (err) {
    await page.screenshot({ path: path.join(SHOTS, '31-g2-failed.png') }).catch(() => {});
    record('G2 full-price order is covered by store credit', 'FAIL', err.message.slice(0, 260));
  }
} finally {
  await browser.close();
}

const out = path.resolve('reports/partner-test/credit-only.json');
fs.writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), base: BASE, rows }, null, 2));
console.log('\nreport → ' + out);
process.exit(rows.some((r) => r.status === 'FAIL') ? 1 : 0);
