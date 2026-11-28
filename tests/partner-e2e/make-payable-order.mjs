/**
 * Creates one fresh referred order and prints its OxaPay sandbox invoice link.
 *
 * The invoice itself sits behind a Cloudflare human check, so the payment has to
 * be clicked by a human in a real browser. This script only prepares the order
 * and the link; verify-payment.mjs then polls D1 until the webhook lands.
 *
 *   node tests/partner-e2e/make-payable-order.mjs
 *   REF_CODE=E2EPAR36-E2E1RLU node tests/partner-e2e/make-payable-order.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE = (process.env.BASE_URL || 'https://pepmake.com').replace(/[/]+$/, '');
const HEADED = process.env.HEADED === '1';
const REF = process.env.REF_CODE || 'E2EPAR36-E2E1RLU';
const RUN = Date.now().toString(36).toUpperCase();

const BUYER = {
  name: 'E2E Payable ' + RUN,
  email: 'e2e.payable.' + RUN + '@example.com',
  phone: '+1 555 010 4455',
  address: '350 5th Ave',
  postal: '10118',
  country: 'United States',
};

async function passGate(page) {
  for (let i = 0; i < 4; i += 1) {
    const enter = page.getByRole('button', { name: /21 or older/i }).first();
    if (!(await enter.count())) {
      await page.waitForTimeout(600);
      if (!(await enter.count())) return;
    }
    if (await enter.isVisible().catch(() => false)) {
      await enter.click({ force: true }).catch(() => {});
      await page.waitForTimeout(800);
      if (!(await page.locator('text=Age & Research-Use Verification').first().isVisible().catch(() => false))) return;
    } else {
      await page.waitForTimeout(500);
    }
  }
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
    await page.waitForTimeout(300);
  }
}

async function gotoPage(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await passGate(page);
  await dismissBlockers(page);
  await page.waitForTimeout(400);
}

async function main() {
  const browser = await chromium.launch({ headless: !HEADED });
  const context = await browser.newContext({ viewport: { width: 900, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);

  await gotoPage(page, BASE + '/products?ref=' + encodeURIComponent(REF));
  const stored = await page.evaluate(() => localStorage.getItem('pepmake_ref'));
  if (stored !== REF) throw new Error('referral code not stored, got ' + stored);

  const add = page.getByRole('button', { name: /add to cart/i }).first();
  await add.click();
  await page.waitForTimeout(900);

  await gotoPage(page, BASE + '/checkout');
  await page.waitForSelector('#co-email', { timeout: 20000 });

  await page.fill('#co-name', BUYER.name);
  await page.fill('#co-email', BUYER.email);
  await page.fill('#co-phone', BUYER.phone);
  await page.fill('#co-address', BUYER.address);
  await page.fill('#co-postal', BUYER.postal);
  const country = page.locator('input[autocomplete="country-name"]').first();
  await country.click();
  await country.fill(BUYER.country);
  await page.waitForTimeout(400);
  await page.getByRole('option', { name: new RegExp(BUYER.country, 'i') }).first().click();
  await page.waitForTimeout(600);

  await dismissBlockers(page);
  const ruo = page.getByRole('checkbox').first();
  if (await ruo.count() && await ruo.isVisible().catch(() => false)) {
    await ruo.check({ force: true }).catch(() => {});
    await page.waitForTimeout(300);
  }

  let captured = null;
  page.on('response', async (res) => {
    if (!res.url().includes('/api/checkout/submit') || res.request().method() !== 'POST') return;
    try { captured = { status: res.status(), data: await res.json() }; } catch { captured = { status: res.status(), data: {} }; }
  });

  await page.getByRole('button', { name: /^continue$/i }).last().click();
  for (let i = 0; i < 20 && !captured; i += 1) {
    await page.waitForTimeout(1000);
    const yes = page.getByRole('button', { name: /yes.*pay with crypto/i }).first();
    if ((await yes.count()) && await yes.isVisible().catch(() => false)) {
      await yes.click().catch(() => {});
      await page.waitForTimeout(1000);
    }
  }
  if (!captured || !captured.data || !captured.data.orderNumber) {
    throw new Error('checkout did not return an order: ' + JSON.stringify(captured).slice(0, 300));
  }

  const out = {
    createdAt: new Date().toISOString(),
    ref: REF,
    buyerEmail: BUYER.email,
    orderNumber: captured.data.orderNumber,
    finalTotal: captured.data.finalTotal,
    payLink: captured.data.payLink,
    discountApplied: captured.data.discountApplied,
    isSelfReferral: captured.data.isSelfReferral,
    promoBlocked: captured.data.promoBlocked,
  };
  const file = path.resolve('reports/partner-test/payment-handoff.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));

  await browser.close();
}

main().catch((err) => {
  console.error('make-payable-order failed: ' + (err && err.stack ? err.stack : err));
  process.exitCode = 1;
});
