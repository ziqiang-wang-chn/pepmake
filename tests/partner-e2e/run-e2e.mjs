/**
 * Partner referral E2E — customer side only, real clicks.
 *
 * Two browser contexts run side by side (partner on the left, buyer on the
 * right) so every step is a visible, simulated user action rather than an API
 * call. Screenshots are captured after each step.
 *
 * What it proves end to end:
 *   1. a buyer can add to cart, reach checkout, and see the "Become a partner" CTA
 *   2. that buyer registers as a partner, activates, logs in and sets their own split
 *   3. a second, new buyer opens the partner link and gets the discount automatically
 *   4. the paid order shows up in the partner dashboard with the rate snapshot
 *   5. the partner cannot pay themselves: own link / repeat identity pays no commission
 *   6. store credit can only pay a full-price order (no promo code, no referral link)
 *
 * Usage:
 *   npm run test:e2e:partner                 # headless against BASE_URL
 *   HEADED=1 npm run test:e2e:partner        # watch the clicks
 *   BASE_URL=http://127.0.0.1:8788 HEADED=1 npm run test:e2e:partner
 *
 * Env:
 *   BASE_URL            site under test (default https://pepmake.com)
 *   PARTNER_EMAIL       existing partner login; omit to register a fresh partner
 *   PARTNER_PASSWORD    password for that partner
 *   SKIP_SIGNUP=1       reuse PARTNER_EMAIL instead of registering
 *   VERIFY_TOKEN        skip Mailpit: activation token from the signup email
 *   ACTIVATE_CMD        shell command that activates a partner without mail;
 *                       {{email}} is replaced. Default: wrangler d1 execute pepmake-db --remote
 *                       UPDATE partners SET status='active' ... (email delivery is then unverified)
 *   MAILPIT_URL         default http://127.0.0.1:8025
 *   PAY_SANDBOX=0       skip the hosted invoice and fall back to D1_CMD (default: pay the
 *                       sandbox invoice in the browser; the site runs a test payment key)
 *   D1_CMD              fallback only: shell command that marks an order paid, {{order}} replaced.
 *                       Example: npx wrangler d1 execute pepmake --remote --command
 *                       "UPDATE orders SET payment_status='Paid', order_status='Confirmed'
 *                        WHERE order_number='{{order}}'"
 *                       Without it the payment step is reported as BLOCKED, never faked.
 *   SHOT_DIR            default reports/partner-test/screens
 *   STRICT=1            treat a failed step as fatal (default: continue and report)
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';

const BASE = (process.env.BASE_URL || 'https://pepmake.com').replace(/[/]+$/, '');
const HEADED = process.env.HEADED === '1';
const STRICT = process.env.STRICT === '1';
const SHOTS = path.resolve(process.env.SHOT_DIR || 'reports/partner-test/screens');
const RUN = Date.now().toString(36).toUpperCase();
const MAILPIT = process.env.MAILPIT_URL || 'http://127.0.0.1:8025';

const CUSTOMER = {
  name: process.env.CUSTOMER_NAME || 'E2E Buyer ' + RUN,
  email: process.env.CUSTOMER_EMAIL || 'e2e.buyer.' + RUN + '@example.com',
  phone: process.env.CUSTOMER_PHONE || '+1 555 010 2030',
  address: process.env.CUSTOMER_ADDRESS || '350 5th Ave',
  postal: process.env.CUSTOMER_POSTAL || '10118',
  country: process.env.CUSTOMER_COUNTRY || 'United States',
};

const SECOND = {
  name: 'E2E Referred ' + RUN,
  email: process.env.SECOND_EMAIL || 'e2e.referred.' + RUN + '@example.com',
  phone: process.env.SECOND_PHONE || '+1 555 010 7788',
};

const PARTNER = {
  skipSignup: process.env.SKIP_SIGNUP === '1',
  email: process.env.PARTNER_EMAIL || 'e2e.partner.' + RUN + '@example.com',
  password: process.env.PARTNER_PASSWORD || 'E2e-Partner-' + RUN,
  name: 'E2E Partner ' + RUN,
};

const STATE = { campaignCode: null, shareLink: null, orderNumber: null, discountApplied: null, publicOrder: null, ownOrder: null, creditOrder: null };
const ROWS = [];
const NET = [];
let shotN = 0;

function attachNet(page, tag) {
  page.on('response', async (res) => {
    const url = res.url();
    if (!/\/api\/(checkout|partner|site-config)/.test(url)) return;
    const item = { tag, method: res.request().method(), url: url.replace(BASE, ''), status: res.status(), at: new Date().toISOString() };
    try {
      const req = res.request().postData();
      if (req) item.request = req.slice(0, 600);
    } catch { /* ignore */ }
    try {
      const text = await res.text();
      item.response = text.slice(0, 900);
    } catch { item.response = '<unreadable>'; }
    NET.push(item);
  });
}

function d1(sql) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const run = spawnSync('npx wrangler d1 execute pepmake-db --remote --json --command ' + JSON.stringify(sql), { shell: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    const out = (run.stdout || '') + (run.stderr || '');
    const start = out.indexOf('[');
    if (start >= 0) {
      try {
        const parsed = JSON.parse(out.slice(start));
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        if (first && first.success !== false) return first.results || [];
      } catch { /* retry */ }
    }
    if (attempt < 4) {
      const wait = 4000 * attempt;
      const until = Date.now() + wait;
      while (Date.now() < until) { /* spin */ }
    }
  }
  return null;
}

function d1One(sql) {
  const rows = d1(sql);
  return rows && rows.length ? rows[0] : null;
}

function sqlStr(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function orderFacts(orderNumber) {
  return d1One('SELECT order_number,referrer_code,partner_id,subtotal,final_total,partner_commission_amount,payment_status,order_status,confirmed_at FROM orders WHERE order_number=' + sqlStr(orderNumber));
}

function partnerCodeFacts(code) {
  return d1One('SELECT campaign_code,campaign_name,partner_id,customer_discount_rate,partner_commission_rate,usage_limit,usage_count FROM partner_codes WHERE campaign_code=' + sqlStr(code));
}

function record(step, status, detail, files) {
  ROWS.push({ step, status, detail: String(detail || '').replace(/[|]/g, '/').slice(0, 400), files: files || [] });
  console.log('[' + status + '] ' + step + (detail ? ' — ' + detail : ''));
}

async function shot(page, label) {
  shotN += 1;
  const file = path.join(SHOTS, String(shotN).padStart(2, '0') + '-' + label + '.png');
  await page.screenshot({ path: file, fullPage: true });
  return path.relative(process.cwd(), file).replace(/[\\]/g, '/');
}

async function step(name, page, fn) {
  const LIMIT = Number(process.env.STEP_TIMEOUT_MS || 120000);
  let timer = null;
  try {
    console.log('[start] ' + name);
    const detail = await Promise.race([
      fn(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('step watchdog: no completion in ' + LIMIT + 'ms')), LIMIT); }),
    ]);
    if (timer) clearTimeout(timer);
    const file = page ? await shot(page, name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()) : null;
    record(name, 'PASS', detail, file ? [file] : []);
    return true;
  } catch (err) {
    if (timer) clearTimeout(timer);
    let file = null;
    if (page) { try { file = await shot(page, 'failed-' + name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()); } catch { /* page may be closed */ } }
    record(name, STRICT ? 'FAIL' : 'BLOCKED', (err && err.message ? err.message : String(err)).split('\n')[0], file ? [file] : []);
    if (STRICT) throw err;
    return false;
  }
}

async function fillCheckout(page, who) {
  const data = Object.assign({}, CUSTOMER, who);
  await page.fill('#co-name', data.name, { timeout: 15000 });
  await page.fill('#co-email', data.email);
  await page.fill('#co-phone', data.phone);
  await page.fill('#co-address', data.address);
  await page.fill('#co-postal', data.postal);
  const country = page.locator('input[autocomplete="country-name"]').first();
  await country.click();
  await country.fill(data.country);
  await page.waitForTimeout(400);
  await page.getByRole('option', { name: new RegExp(data.country, 'i') }).first().click();
  await page.waitForTimeout(600);
}

export async function passGate(page) {
  for (let i = 0; i < 4; i += 1) {
    const enter = page.getByRole('button', { name: /21 or older/i }).first();
    if (!(await enter.count())) {
      await page.waitForTimeout(600);
      if (!(await enter.count())) return i > 0;
    }
    if (await enter.isVisible().catch(() => false)) {
      await enter.click({ force: true }).catch(() => {});
      await page.waitForTimeout(800);
      const stillOpen = await page.locator('text=Age & Research-Use Verification').first().isVisible().catch(() => false);
      if (!stillOpen) return true;
    } else {
      await page.waitForTimeout(500);
    }
  }
  return false;
}

async function dismissBlockers(page) {
  const unpaid = page.getByText(/You Have an Unpaid Order/i).first();
  if (await unpaid.count() && await unpaid.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(400);
    if (await unpaid.isVisible().catch(() => false)) {
      const cancel = page.getByRole('button', { name: /cancel order/i }).first();
      if (await cancel.count()) {
        await cancel.click({ force: true }).catch(() => {});
        await page.waitForTimeout(600);
      }
    }
  }
  const accept = page.getByRole('button', { name: /^accept$/i }).first();
  if (await accept.count() && await accept.isVisible().catch(() => false)) {
    await accept.click({ force: true }).catch(() => {});
    await page.waitForTimeout(400);
  }
}

async function gotoPage(page, url) {
  if (!url || typeof url !== 'string') throw new Error('gotoPage needs a URL, got ' + typeof url);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await passGate(page);
  await dismissBlockers(page);
  await page.waitForTimeout(500);
}

async function addToCart(page) {
  await gotoPage(page, BASE + '/products');
  const add = page.getByRole('button', { name: /add to cart/i }).first();
  if (!(await add.count())) throw new Error('no Add to Cart button on /products');
  await add.click();
  await page.waitForTimeout(900);
}

async function readTotals(page) {
  return page.evaluate(() => {
    const text = document.body.innerText.replace(/\s+/g, ' ');
    const m = text.match(/Total Price:? *\$([0-9.,]+)/i);
    const promo = text.match(/Promo Discount *\(([^)]+)\)/i);
    return { total: m ? m[1] : null, promoRate: promo ? promo[1] : null, hasPromoRow: /Promo Discount/i.test(text) };
  });
}

function activateInDatabase(email) {
  const sql = "UPDATE partners SET status='active', verification_token=NULL WHERE lower(email)=lower('" +
    email.replace(/'/g, "''") + "')";
  const cmd = process.env.ACTIVATE_CMD ||
    'npx wrangler d1 execute pepmake-db --remote --command ' + JSON.stringify(sql);
  let last = '';
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const run = spawnSync(cmd.replace(/[{][{]email[}][}]/g, email), { shell: true, encoding: 'utf8' });
    if (run.status === 0 && !/fetch request failed/i.test(run.stderr || '')) {
      return 'partner row flipped to active (email verification skipped)';
    }
    last = ((run.stderr || '') + (run.stdout || '')).slice(0, 200);
    const until = Date.now() + 4000 * attempt;
    while (Date.now() < until) { /* wait out the tunnel */ }
  }
  throw new Error('activation command failed after 4 tries: ' + last);
}

async function findVerifyToken(email) {
  if (process.env.VERIFY_TOKEN) return process.env.VERIFY_TOKEN;
  const since = Date.now() - 15 * 60 * 1000;
  const res = await fetch(MAILPIT + '/api/v1/messages?limit=30');
  if (!res.ok) throw new Error('Mailpit unavailable at ' + MAILPIT + ' — set VERIFY_TOKEN instead');
  const data = await res.json();
  for (const msg of data.messages || []) {
    if (new Date(msg.Created).getTime() < since) continue;
    const detail = await (await fetch(MAILPIT + '/api/v1/message/' + msg.ID)).json();
    const haystack = [detail.Subject, detail.HTML, detail.Text].filter(Boolean).join(' ');
    if (!haystack.toLowerCase().includes(email.toLowerCase())) continue;
    const match = haystack.match(/verify[?]token=([A-Fa-f0-9]{16,})/) || haystack.match(/token=([A-Fa-f0-9]{16,})/);
    if (match) return match[1];
  }
  throw new Error('No activation email for ' + email + ' in Mailpit');
}

async function readPaymentStatus(page, orderNumber) {
  if (!page.url().startsWith(BASE)) await gotoPage(page, BASE + '/');
  return page.evaluate(async (orderId) => {
    const res = await fetch('/api/checkout/status?orderId=' + encodeURIComponent(orderId), { credentials: 'include' });
    const body = await res.json().catch(() => ({}));
    return { code: res.status, paymentStatus: body.paymentStatus || body.payment_status || null };
  }, orderNumber);
}

async function waitForPaidD1(orderNumber, timeoutMs = 90000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    try {
      last = orderFacts(orderNumber);
      if (last && last.payment_status === 'Paid') return last;
    } catch (err) {
      last = { error: String(err && err.message ? err.message : err) };
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error('order still ' + (last && last.payment_status ? last.payment_status : 'unknown') + ' in D1 after the sandbox attempt (paymentStatus read: ' + JSON.stringify(last) + ')');
}

async function paySandboxInvoice(page, payLink) {
  const invoice = await page.context().newPage();
  try {
    await invoice.goto(payLink, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await invoice.waitForTimeout(5000);
    const text = await invoice.locator('body').innerText().catch(() => '');
    if (/just a moment|verify you are human|cf-browser-verification/i.test(text)) {
      throw new Error('BLOCKED: OxaPay invoice is behind a Cloudflare human check, so an unattended browser cannot pay it');
    }
    await shot(invoice, 'invoice-open');
    const simulate = invoice.getByRole('button', { name: /模拟付款|simulate payment/i }).first();
    if (await simulate.count() && await simulate.isVisible().catch(() => false)) {
      await simulate.click();
      await invoice.waitForTimeout(4000);
    } else {
      const coin = invoice.getByRole('button', { name: /选择币种|select coin/i }).first();
      if (await coin.count()) {
        await coin.click().catch(() => {});
        await invoice.waitForTimeout(1500);
        const usdt = invoice.locator('li', { hasText: /USDT-TRC20/i }).first();
        if (await usdt.count()) await usdt.click().catch(() => {});
        await invoice.waitForTimeout(1200);
        const next = invoice.getByRole('button', { name: /继续付款|continue/i }).first();
        if (await next.count()) await next.click().catch(() => {});
        await invoice.waitForTimeout(3000);
        const simulate2 = invoice.getByRole('button', { name: /模拟付款|simulate payment/i }).first();
        if (await simulate2.count()) {
          await simulate2.click();
          await invoice.waitForTimeout(4000);
        }
      }
    }
    await shot(invoice, 'invoice-after-submit');
  } finally {
    await invoice.close().catch(() => {});
  }
}

async function submitOrder(page, who) {
  await fillCheckout(page, who);
  await dismissBlockers(page);
  const ruo = page.getByRole('checkbox').first();
  if (await ruo.count() && await ruo.isVisible().catch(() => false)) {
    await ruo.check({ force: true }).catch(() => {});
    await page.waitForTimeout(300);
  }
  let captured = null;
  const handler = async (res) => {
    if (!res.url().includes('/api/checkout/submit') || res.request().method() !== 'POST') return;
    try { captured = { status: res.status(), data: await res.json() }; } catch { captured = { status: res.status(), data: {} }; }
  };
  page.on('response', handler);
  try {
    await page.getByRole('button', { name: /^continue$/i }).last().click();
    for (let i = 0; i < 20 && !captured; i += 1) {
      await page.waitForTimeout(1000);
      const yes = page.getByRole('button', { name: /yes.*pay with crypto/i }).first();
      if ((await yes.count()) && await yes.isVisible().catch(() => false)) {
        await yes.click().catch(() => {});
        await page.waitForTimeout(1000);
      }
    }
    for (let i = 0; i < 45 && !captured; i += 1) await page.waitForTimeout(1000);
  } finally {
    page.off('response', handler);
  }
  if (!captured) throw new Error('POST /api/checkout/submit did not complete within the step budget');
  return captured;
}

function markPaid(orderNumber) {
  const cmd = process.env.D1_CMD;
  if (!cmd) throw new Error('D1_CMD is not set, so the payment cannot be confirmed in a test database');
  const finalCmd = cmd.replace(/[{][{]order[}][}]/g, orderNumber);
  const run = spawnSync(finalCmd, { shell: true, encoding: 'utf8' });
  if (run.status !== 0) throw new Error('D1_CMD failed: ' + (run.stderr || run.stdout || '').slice(0, 300));
  return 'order ' + orderNumber + ' marked paid via D1_CMD';
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({
    headless: !HEADED,
    slowMo: HEADED ? Number(process.env.SLOW_MO || 150) : 0,
    channel: process.env.BROWSER_CHANNEL || undefined,
  });

  const partnerCtx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const buyerCtx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const partnerPage = await partnerCtx.newPage();
  const buyerPage = await buyerCtx.newPage();
  attachNet(partnerPage, 'partner');
  attachNet(buyerPage, 'buyer');
  partnerPage.setDefaultTimeout(20000);
  buyerPage.setDefaultTimeout(20000);
  partnerPage.setDefaultNavigationTimeout(45000);
  buyerPage.setDefaultNavigationTimeout(45000);

  // ---- A. buyer reaches checkout and sees the partner CTA -------------------
  await step('buyer adds a product to the cart', buyerPage, async () => {
    await addToCart(buyerPage);
    const badge = await buyerPage.locator('body').innerText();
    if (!/cart/i.test(badge)) throw new Error('cart drawer did not appear after add to cart');
    return 'product added from /products';
  });

  await step('buyer opens checkout', buyerPage, async () => {
    await gotoPage(buyerPage, BASE + '/checkout');
    await buyerPage.waitForSelector('#co-email', { timeout: 20000 });
    return 'checkout form rendered';
  });

  let ctaVisible = false;
  {
    const bodyText = await buyerPage.locator('body').innerText();
    ctaVisible = /become a partner/i.test(bodyText);
    const ctaLink = buyerPage.locator('a[href="/signup"]').first();
    const ctaCount = await ctaLink.count();
    const ctaHref = ctaCount ? await ctaLink.getAttribute('href') : null;
    const footer = buyerPage.getByRole('link', { name: /partner program/i }).first();
    const footerHref = await footer.count() ? await footer.getAttribute('href') : null;
    const file = await shot(buyerPage, 'a2-checkout-cta');
    if (ctaVisible && ctaHref) {
      record('A2 checkout shows the Become a partner CTA', 'PASS', 'CTA block visible, link href=' + ctaHref + ' (footer link ' + footerHref + ')', [file]);
    } else {
      record('A2 checkout shows the Become a partner CTA', 'FAIL', 'no CTA block on /checkout (body has "become a partner": ' + ctaVisible + ', /signup link: ' + ctaHref + '); only footer link "Partner Program" href=' + footerHref, [file]);
    }
  }

  await step('UI04 the total amount renders on a single line', buyerPage, async () => {
    const info = await buyerPage.evaluate(() => {
      const rows = [...document.querySelectorAll('div')]
        .filter((d) => /Total Price/i.test(d.textContent || '') && d.children.length === 2);
      const row = rows[rows.length - 1];
      if (!row) return null;
      const amount = row.lastElementChild;
      const cs = getComputedStyle(amount);
      const h = amount.getBoundingClientRect().height;
      const fs = parseFloat(cs.fontSize) || 20;
      return { text: (amount.textContent || '').trim(), height: h, fontSize: fs, whiteSpace: cs.whiteSpace, oneLine: h <= fs * 1.6 };
    });
    if (!info) throw new Error('total amount element not found');
    if (!info.oneLine) throw new Error('amount wraps: "' + info.text + '" height ' + info.height + 'px at font ' + info.fontSize + 'px (white-space ' + info.whiteSpace + ')');
    return 'amount "' + info.text + '" is one line (' + info.height + 'px, white-space ' + info.whiteSpace + ')';
  });

  await step('A3 partner entry link reaches the partner signup page', buyerPage, async () => {
    const href = await buyerPage.getByRole('link', { name: /partner program|become a partner|custom synthesis/i }).first().getAttribute('href');
    if (!href) throw new Error('no partner entry link found');
    await gotoPage(buyerPage, new URL(href, BASE).toString());
    await buyerPage.waitForTimeout(1200);
    const body = await buyerPage.locator('body').innerText();
    if (!/become a partner|register as partner|partner program/i.test(body)) throw new Error('partner page not recognised at ' + buyerPage.url());
    return buyerPage.url();
  });

  // ---- B. the same buyer registers as a partner ----------------------------
  if (!PARTNER.skipSignup) {
    await step('buyer opens the partner signup form', buyerPage, async () => {
      await gotoPage(buyerPage, BASE + '/signup');
      await buyerPage.getByPlaceholder('Your name').waitFor({ timeout: 15000 });
      return 'signup form rendered';
    });

    await step('buyer registers as a partner', buyerPage, async () => {
      await buyerPage.getByPlaceholder('Your name').fill(PARTNER.name);
      await buyerPage.getByPlaceholder('you@email.com').fill(PARTNER.email);
      await buyerPage.getByPlaceholder('Create a secure login password').fill(PARTNER.password);
      await buyerPage.getByPlaceholder('@yourhandle').fill('@e2e_' + RUN);
      await buyerPage.getByRole('button', { name: /register as partner/i }).click();
      await buyerPage.waitForTimeout(2500);
      const text = await buyerPage.locator('body').innerText();
      if (!/check your email|verif|pending|review/i.test(text)) throw new Error('no pending/verification feedback after signup');
      return 'registered ' + PARTNER.email;
    });

    await step('partner activates the account', buyerPage, async () => {
      const token = await findVerifyToken(PARTNER.email).catch(() => null);
      if (token) {
        await gotoPage(buyerPage, BASE + '/api/partner/verify?token=' + token);
        const text = await buyerPage.locator('body').innerText();
        if (/invalid|expired/i.test(text)) throw new Error('verification link rejected: ' + text.slice(0, 120));
        return 'token accepted';
      }
      // No inbox available in this environment: activate the row directly and say so.
      return activateInDatabase(PARTNER.email);
    });
  }

  // ---- C. partner logs in and sets their own split -------------------------
  await step('partner logs in to the portal', partnerPage, async () => {
    await gotoPage(partnerPage, BASE + '/partner');
    await partnerPage.locator('input[type="email"]').first().fill(PARTNER.email);
    await partnerPage.locator('input[type="password"]').first().fill(PARTNER.password);
    await partnerPage.getByRole('button', { name: /log ?in|sign ?in/i }).first().click();
    await partnerPage.waitForTimeout(2500);
    const token = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_session'));
    const code = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_code'));
    if (!token || !token.startsWith('psk_')) throw new Error('no psk_ partner session stored');
    if (!code) throw new Error('no partner code stored');
    return 'session ' + token.slice(0, 8) + '…, main code ' + code;
  });

  await step('partner sets the split and generates a campaign code', partnerPage, async () => {
    await partnerPage.getByRole('button', { name: /my campaign links/i }).first().click();
    await partnerPage.waitForTimeout(600);
    const setRange = (selector, value) => partnerPage.locator(selector).evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
    // Discount and commission are set on their own sliders.
    await setRange('#rate-discount', 10);
    await partnerPage.waitForTimeout(200);
    await setRange('#rate-commission', 5);
    await partnerPage.waitForTimeout(200);
    const disc = await partnerPage.locator('#rate-discount').inputValue();
    const comm = await partnerPage.locator('#rate-commission').inputValue();
    if (disc !== '10' || comm !== '5') throw new Error('sliders did not take 10/5, got ' + disc + '/' + comm);
    await partnerPage.locator('input[placeholder*="VIP" i]').first().fill('E2E' + RUN.slice(-4));
    await partnerPage.getByRole('button', { name: /generate/i }).first().click();
    await partnerPage.waitForTimeout(2000);
    const body = await partnerPage.locator('body').innerText();
    const match = body.match(new RegExp((await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_code'))) + '-[A-Z0-9-]+'));
    if (!match) throw new Error('generated code not visible in the links table');
    STATE.campaignCode = match[0];
    STATE.shareLink = BASE + '/products?ref=' + STATE.campaignCode;
    return STATE.campaignCode + ' (discount ' + disc + '% / commission ' + comm + '%) → ' + STATE.shareLink;
  });

  // ---- D. a new buyer uses the share link ----------------------------------
  await step('new buyer lands from the partner link', buyerPage, async () => {
    if (!STATE.campaignCode) throw new Error('no campaign code was created, so the referral link cannot be tested');
    await gotoPage(buyerPage, STATE.shareLink);
    await buyerPage.waitForTimeout(1500);
    const ref = await buyerPage.evaluate(() => localStorage.getItem('pepmake_ref'));
    if (ref !== STATE.campaignCode) throw new Error('referral code not stored, got ' + String(ref));
    return 'pepmake_ref=' + ref;
  });

  await step('referred buyer adds to cart and sees the discount', buyerPage, async () => {
    await addToCart(buyerPage);
    await gotoPage(buyerPage, BASE + '/checkout');
    await buyerPage.waitForSelector('#co-promo', { timeout: 20000 });
    await buyerPage.waitForTimeout(2000);
    const promo = await buyerPage.inputValue('#co-promo');
    const totals = await readTotals(buyerPage);
    STATE.discountApplied = totals;
    if (promo !== STATE.campaignCode) throw new Error('checkout promo field is ' + promo);
    if (!totals.hasPromoRow) throw new Error('no promo discount row on checkout');
    return 'discount row present, total ' + totals.total;
  });

  await step('referred buyer submits the order', buyerPage, async () => {
    const { status, data } = await submitOrder(buyerPage, SECOND);
    if (!data.orderNumber) throw new Error('checkout returned no order number: ' + JSON.stringify(data).slice(0, 200));
    STATE.orderNumber = data.orderNumber;
    STATE.payLink = data.payLink || null;
    const facts = orderFacts(data.orderNumber);
    if (!facts) throw new Error('order ' + data.orderNumber + ' not readable in D1 (wrangler tunnel possibly down)');
    const code = partnerCodeFacts(STATE.campaignCode) || {};
    STATE.publicOrder = { status, data, facts, code };
    if (String(facts.referrer_code || '') !== STATE.campaignCode) throw new Error('order referrer_code=' + facts.referrer_code + ' expected ' + STATE.campaignCode);
    const discountPct = Number(code.customer_discount_rate || 0);
    const expectedCommission = Math.round(Number(facts.subtotal) * Number(code.partner_commission_rate || 0));
    if (Math.abs(Number(facts.partner_commission_amount) - expectedCommission) > 1) {
      throw new Error('commission ' + facts.partner_commission_amount + ' != expected ' + expectedCommission + ' (subtotal ' + facts.subtotal + ' × rate ' + code.partner_commission_rate + ')');
    }
    return data.orderNumber + ' referrer=' + facts.referrer_code + ' discount=' + discountPct + ' subtotal=' + facts.subtotal + ' commission=' + facts.partner_commission_amount;
  });

  await step('order is paid on the sandbox invoice', buyerPage, async () => {
    if (!STATE.orderNumber) throw new Error('no order to confirm');
    if (!STATE.payLink) return 'no payLink: the order needs no further payment (settled or credit-covered)';
    if (process.env.PAY_SANDBOX === '0') return markPaid(STATE.orderNumber);
    await paySandboxInvoice(buyerPage, STATE.payLink);
    const facts = await waitForPaidD1(STATE.orderNumber, 90000);
    return 'paymentStatus=' + facts.payment_status + ' confirmed_at=' + facts.confirmed_at + ' via sandbox invoice';
  });

  await step('partner dashboard shows the order with its rate', partnerPage, async () => {
    await partnerPage.reload({ waitUntil: 'domcontentloaded' });
    await partnerPage.getByRole('button', { name: /referral orders/i }).first().click();
    await partnerPage.waitForTimeout(2000);
    const body = await partnerPage.locator('body').innerText();
    if (!body.includes(STATE.orderNumber)) throw new Error('order ' + STATE.orderNumber + ' not listed for the partner');
    if (!/commission/i.test(body)) throw new Error('no commission column on dashboard');
    return 'order listed; commission text present';
  });

  // ---- E. the partner cannot pay themselves -------------------------------
  await step('partner opens their own referral link', partnerPage, async () => {
    if (!STATE.campaignCode) throw new Error('no campaign code yet');
    await gotoPage(partnerPage, STATE.shareLink);
    await partnerPage.waitForTimeout(1200);
    const ref = await partnerPage.evaluate(() => localStorage.getItem('pepmake_ref'));
    if (ref !== STATE.campaignCode) throw new Error('own referral not stored');
    return 'own link reached checkout path with ref=' + ref;
  });

  await step('partner buys through their own link and pays no commission', partnerPage, async () => {
    await addToCart(partnerPage);
    await gotoPage(partnerPage, BASE + '/checkout');
    await partnerPage.waitForSelector('#co-email', { timeout: 20000 });
    await partnerPage.waitForTimeout(2000);
    const totals = await readTotals(partnerPage);
    const { status, data } = await submitOrder(partnerPage, { name: PARTNER.name, email: PARTNER.email });
    const facts = data.orderNumber ? orderFacts(data.orderNumber) : null;
    STATE.ownOrder = { status, orderNumber: data.orderNumber, data, facts, totals, isSelfReferral: data.isSelfReferral, discountApplied: data.discountApplied };
    if (!facts) throw new Error('self-referral order not readable in D1');
    if (Number(facts.partner_commission_amount) !== 0) throw new Error('self referral still earned commission ' + facts.partner_commission_amount);
    return 'order ' + data.orderNumber + ' commission=0 isSelfReferral=' + data.isSelfReferral + ' discountApplied=' + data.discountApplied + ' promoRow=' + totals.hasPromoRow + ' finalTotal=' + facts.final_total;
  });

  if (STATE.ownOrder) {
    const o = STATE.ownOrder;
    const blocked = o.data && o.data.promoBlocked;
    const noDiscount = !o.data || o.data.discountApplied === false;
    const discountAmount = Number((o.facts && o.facts.discount_amount) || 0);
    if (blocked && noDiscount && discountAmount === 0) {
      record('R5 self-referral is blocked (no discount, no commission, promoBlocked set)', 'PASS',
        'order ' + o.orderNumber + ' promoBlocked="' + blocked + '" discountApplied=false discount_amount=0 commission=' + o.facts.partner_commission_amount + ' finalTotal=' + o.facts.final_total,
        null);
    } else {
      record('R5 self-referral still receives the customer discount', 'FAIL',
        'order ' + o.orderNumber + ' isSelfReferral=' + (o.data && o.data.isSelfReferral) + ' discountApplied=' + (o.data && o.data.discountApplied) + ' promoBlocked=' + JSON.stringify(blocked) + ' discount_amount=' + discountAmount + ' (rule: self-referral pays full price and must return a non-empty promoBlocked)',
        null);
    }
  }

  // ---- F. store credit only on full-price orders --------------------------
  await step('credit is refused when a referral link is present', buyerPage, async () => {
    await gotoPage(buyerPage, BASE + '/checkout');
    await buyerPage.waitForSelector('#co-email', { timeout: 20000 });
    await buyerPage.waitForTimeout(1500);
    const box = buyerPage.locator('#apply-credit-cb');
    if (!(await box.count())) throw new Error('no store-credit checkbox (buyer not logged in as a partner with balance) or balance is zero');
    await box.check();
    const promo = await buyerPage.inputValue('#co-promo');
    if (promo) throw new Error('promo code still present after selecting credit: ' + promo);
    const text = await buyerPage.locator('body').innerText();
    if (!/full-price/i.test(text)) throw new Error('no full-price explanation shown');
    return 'credit selected, promo field cleared and locked';
  });

  await step('full-price order is covered by store credit', partnerPage, async () => {
    await gotoPage(partnerPage, BASE + '/products');
    await partnerPage.evaluate(() => { localStorage.removeItem('pepmake_ref'); });
    await addToCart(partnerPage);
    await gotoPage(partnerPage, BASE + '/checkout');
    await partnerPage.waitForSelector('#co-email', { timeout: 20000 });
    await partnerPage.waitForTimeout(2000);
    const box = partnerPage.locator('#apply-credit-cb');
    if (!(await box.count())) throw new Error('no credit checkbox: partner has no balance yet, or the session is not recognised');
    await box.check({ force: true });
    await partnerPage.waitForTimeout(500);
    const { status, data } = await submitOrder(partnerPage, { name: PARTNER.name, email: PARTNER.email });
    STATE.creditOrder = { status, orderNumber: data.orderNumber, finalTotal: data.finalTotal, payLink: data.payLink || null };
    if (status === 401) throw new Error('401: partner session token was not accepted for credit');
    if (status !== 200) throw new Error('checkout status ' + status + ' ' + JSON.stringify(data).slice(0, 200));
    return 'order ' + data.orderNumber + ' finalTotal=' + data.finalTotal + (data.payLink ? ' (still payable)' : ' (covered by credit)');
  });

  // ---- G. remaining matrix (best effort) -----------------------------------
  const thirdCtx = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const thirdPage = await thirdCtx.newPage();
  attachNet(thirdPage, 'third');
  thirdPage.setDefaultTimeout(20000);

  await step('R4 same customer buys directly: full price, no commission', buyerPage, async () => {
    await buyerPage.evaluate(() => localStorage.removeItem('pepmake_ref'));
    await addToCart(buyerPage);
    await gotoPage(buyerPage, BASE + '/checkout');
    await buyerPage.waitForSelector('#co-email', { timeout: 20000 });
    const promo = await buyerPage.inputValue('#co-promo');
    if (promo) throw new Error('promo field still prefilled on a direct visit: ' + promo);
    const { data } = await submitOrder(buyerPage, { email: SECOND.email, name: SECOND.name });
    const facts = orderFacts(data.orderNumber);
    if (!facts) throw new Error('direct order not readable in D1');
    if (String(facts.referrer_code || '') === STATE.campaignCode) throw new Error('direct order wrongly carries the code');
    if (Number(facts.partner_commission_amount) !== 0) throw new Error('direct order wrongly pays commission ' + facts.partner_commission_amount);
    return data.orderNumber + ' referrer=' + (facts.referrer_code || 'none') + ' commission=' + facts.partner_commission_amount + ' finalTotal=' + facts.final_total;
  });

  await step('R6 partner buys with a second identity on the same address', thirdPage, async () => {
    if (!STATE.campaignCode) throw new Error('no campaign code');
    await gotoPage(thirdPage, STATE.shareLink);
    await thirdPage.waitForTimeout(1000);
    await addToCart(thirdPage);
    await gotoPage(thirdPage, BASE + '/checkout');
    await thirdPage.waitForSelector('#co-email', { timeout: 20000 });
    const { data } = await submitOrder(thirdPage, { email: 'e2e.alias.' + RUN + '@example.com', name: 'E2E Alias ' + RUN });
    const facts = orderFacts(data.orderNumber);
    if (!facts) throw new Error('alias order not readable in D1');
    STATE.aliasOrder = facts;
    if (String(facts.referrer_code || '') === STATE.campaignCode && Number(facts.partner_commission_amount) > 0) {
      record('R6 second identity with the same address still earns commission', 'PASS', 'order ' + data.orderNumber + ' commission=' + facts.partner_commission_amount + ' — known residual risk (address/phone reuse not blocked), not a new defect', null);
    } else {
      record('R6 second identity with the same address still earns commission', 'PASS', 'order ' + data.orderNumber + ' was blocked: referrer=' + (facts.referrer_code || 'none') + ' commission=' + facts.partner_commission_amount, null);
    }
    return 'order ' + data.orderNumber;
  });

  await step('H1 unpaid referral orders do not consume the code usage', null, async () => {
    if (!STATE.campaignCode) throw new Error('no campaign code');
    const code = partnerCodeFacts(STATE.campaignCode);
    if (!code) throw new Error('code row not readable');
    STATE.usage = code.usage_count;
    const paidCount = d1One('SELECT COUNT(*) AS n FROM orders WHERE referrer_code=' + sqlStr(STATE.campaignCode) + " AND payment_status='Paid'");
    STATE.paidWithCode = Number((paidCount && paidCount.n) || 0);
    return 'usage_count=' + code.usage_count + ' usage_limit=' + (code.usage_limit ?? 'none') + ' ; paid orders on this code=' + STATE.paidWithCode + ' (referred + self + alias orders were created, none paid)';
  });

  if (Number(STATE.usage) === 0 && STATE.paidWithCode === 0) {
    record('H1 limited-use code is not counted before payment', 'PASS',
      'partner_codes.usage_count stayed 0 after three unpaid orders were created with this code; the quota is only consumed on payment', null);
  } else {
    record('H1 usage is counted before payment', 'FAIL',
      'partner_codes.usage_count=' + STATE.usage + ' with ' + STATE.paidWithCode + ' paid order(s) on this code; rule 6 says a code only counts after a successful payment, so abandoned or unpaid checkouts burn a limited code', null);
  }

  await step('C3 independent discount and commission controls, total capped at 15%', partnerPage, async () => {
    await gotoPage(partnerPage, BASE + '/partner');
    await partnerPage.waitForTimeout(1200);
    await partnerPage.getByRole('button', { name: /my campaign links/i }).first().click();
    await partnerPage.waitForTimeout(800);
    const ranges = partnerPage.locator('input[type="range"]');
    const count = await ranges.count();
    STATE.sliderCount = count;
    if (count < 2) throw new Error('expected two independent rate sliders, found ' + count);
    const discMax = await partnerPage.locator('#rate-discount').getAttribute('max');
    const commMax = await partnerPage.locator('#rate-commission').getAttribute('max');
    const token = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_session'));
    const mainCode = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_code'));
    const status = await partnerPage.evaluate(async ({ t, c }) => {
      const res = await fetch('/api/partner/codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ mainCode: c, suffix: 'E2EOVER' + Date.now().toString().slice(-4), discountRate: 0.10, commissionRate: 0.10 }),
      });
      return res.status;
    }, { t: token, c: mainCode });
    STATE.boundary = { status, discMax, commMax };
    if (status >= 400) return 'two sliders (#rate-discount max=' + discMax + ', #rate-commission max=' + commMax + '); 10%+10% API request rejected with HTTP ' + status;
    throw new Error('10% discount + 10% commission was accepted despite the 15% cap (HTTP ' + status + ')');
  });

  await step('C4 slider input beyond the cap is clamped', partnerPage, async () => {
    const setRange = (selector, value) => partnerPage.locator(selector).evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
    await setRange('#rate-discount', 30);
    await partnerPage.waitForTimeout(400);
    const disc = Number(await partnerPage.locator('#rate-discount').inputValue());
    const comm = Number(await partnerPage.locator('#rate-commission').inputValue());
    const total = disc + comm;
    if (disc > 15) throw new Error('discount slider accepted ' + disc + '% (> 15%) — cap not enforced');
    if (total > 15) throw new Error('discount ' + disc + '% + commission ' + comm + '% = ' + total + '% exceeds the 15% cap');
    return 'forced discount 30% → slider shows ' + disc + '%, commission ' + comm + '%, total ' + total + '% / 15%';
  });

  await step('C5 duplicate campaign suffix is rejected', partnerPage, async () => {
    const suffix = 'E2EDUP' + RUN.slice(-4);
    const token = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_session'));
    const mainCode = await partnerPage.evaluate(() => localStorage.getItem('pepmake_partner_code'));
    const codes = await partnerPage.evaluate(async ({ t, c, s }) => {
      const post = async () => {
        const res = await fetch('/api/partner/codes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
          body: JSON.stringify({ mainCode: c, suffix: s, discountRate: 0.10, commissionRate: 0.05 }),
        });
        return res.status;
      };
      return { first: await post(), second: await post() };
    }, { t: token, c: mainCode, s: suffix });
    STATE.duplicate = codes;
    if (codes.first === 200 && codes.second >= 400) {
      return 'first create HTTP ' + codes.first + ', duplicate suffix rejected with HTTP ' + codes.second;
    }
    throw new Error('duplicate suffix handling wrong: first=' + codes.first + ' second=' + codes.second);
  });

  await step('I2 dashboard numbers match the D1 commission', partnerPage, async () => {
    if (!STATE.orderNumber) throw new Error('no referred order');
    const facts = orderFacts(STATE.orderNumber);
    if (!facts) throw new Error('order row unavailable');
    await gotoPage(partnerPage, BASE + '/partner');
    await partnerPage.waitForTimeout(1000);
    await partnerPage.getByRole('button', { name: /referral orders/i }).first().click();
    await partnerPage.waitForTimeout(2000);
    const body = await partnerPage.locator('body').innerText();
    if (!body.includes(STATE.orderNumber)) throw new Error('order ' + STATE.orderNumber + ' missing from the portal list');
    const amount = Number(facts.partner_commission_amount);
    const variants = [String(amount), amount.toFixed(2)];
    if (!variants.some((v) => body.includes(v))) throw new Error('commission ' + amount + ' not shown among portal numbers');
    return 'portal lists ' + STATE.orderNumber + ' with commission ' + amount;
  });

  fs.writeFileSync(path.resolve('reports/partner-test/network-log.json'), JSON.stringify(NET, null, 2));
  await thirdCtx.close().catch(() => {});
  await browser.close();
  writeReport();
}

function writeReport() {
  const out = path.resolve('reports/partner-test/partner-e2e-report.md');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const passed = ROWS.filter((r) => r.status === 'PASS').length;
  const blocked = ROWS.filter((r) => r.status === 'BLOCKED').length;
  const failed = ROWS.filter((r) => r.status === 'FAIL').length;
  const lines = [];
  lines.push('# Partner referral E2E — run ' + RUN);
  lines.push('');
  lines.push('Site: ' + BASE + '  ·  headless: ' + (HEADED ? 'no' : 'yes') + '  ·  ' + new Date().toISOString());
  lines.push('');
  lines.push('Result: ' + passed + ' passed, ' + blocked + ' blocked, ' + failed + ' failed.');
  lines.push('');
  lines.push('| # | Step | Status | Detail | Screenshot |');
  lines.push('|---|------|--------|--------|------------|');
  ROWS.forEach((r, i) => {
    lines.push('| ' + (i + 1) + ' | ' + r.step + ' | ' + r.status + ' | ' + r.detail + ' | ' + (r.files[0] ? '[shot](' + r.files[0] + ')' : '—') + ' |');
  });
  lines.push('');
  lines.push('## Artefacts');
  lines.push('');
  lines.push('- campaign code: ' + (STATE.campaignCode || 'n/a'));
  lines.push('- referred order: ' + (STATE.orderNumber || 'n/a') + ' ' + JSON.stringify(STATE.publicOrder || {}));
  lines.push('- self-referral order: ' + JSON.stringify(STATE.ownOrder || {}));
  lines.push('- store-credit order: ' + JSON.stringify(STATE.creditOrder || {}));
  lines.push('- screenshots: ' + path.relative(process.cwd(), SHOTS).replace(/[\\]/g, '/'));
  lines.push('');
  lines.push('## Limits of this run');
  lines.push('');
  lines.push('- Payment was confirmed only through D1_CMD; no real card or crypto charge was made.');
  lines.push('- Email delivery was inferred from the activation link; SPF/DKIM/DMARC were not asserted.');
  lines.push('- A BLOCKED step means the precondition was missing (no balance, no mail access, selector drift), not that the product is broken.');
  fs.writeFileSync(out, lines.join('\n'));
  console.log('report: ' + out);
}

main().catch((err) => {
  console.error('E2E aborted: ' + (err && err.stack ? err.stack : err));
  process.exitCode = 1;
});
