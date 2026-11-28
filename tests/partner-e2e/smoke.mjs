import { chromium } from 'playwright';

const BASE = 'https://pepmake.com';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 160)); });

await page.goto(BASE + '/products', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
const gate = page.getByRole('button', { name: /21 or older/i }).first();
console.log('gate count', await gate.count(), 'visible', await gate.isVisible().catch(() => false));
if (await gate.count()) { await gate.click({ force: true }); await page.waitForTimeout(800); }
console.log('gate after', await page.locator('text=Age & Research-Use Verification').first().isVisible().catch(() => false));

const cookies = page.getByRole('button', { name: /^accept$/i }).first();
if (await cookies.count() && await cookies.isVisible().catch(() => false)) { await cookies.click({ force: true }); await page.waitForTimeout(500); }

const add = page.getByRole('button', { name: /add to cart/i }).first();
console.log('add count', await add.count());
console.log('add visible', await add.isVisible().catch(() => false));
console.log('add enabled', await add.isEnabled().catch(() => false));
const box = await add.boundingBox().catch(() => null);
console.log('box', box);
await add.scrollIntoViewIfNeeded().catch(() => {});
await page.waitForTimeout(500);
try { await add.click({ timeout: 8000 }); console.log('clicked normally'); }
catch (e) { console.log('normal click failed:', e.message.split('\n')[0]); await add.click({ force: true }); console.log('force clicked'); }
await page.waitForTimeout(1500);
const badge = await page.evaluate(() => {
  const cartBtn = document.querySelector('button[class*="cart"], a[href*="cart"]');
  return cartBtn ? (cartBtn.getAttribute('aria-label') || cartBtn.textContent || '').trim().slice(0, 60) : 'no cart btn';
});
console.log('cart button', badge);
console.log('storage', await page.evaluate(() => JSON.stringify({ cart: Object.keys(localStorage).filter((k) => /cart/i.test(k)) })));
await page.screenshot({ path: 'reports/partner-test/screens/smoke-cart.png', fullPage: true });
await browser.close();
