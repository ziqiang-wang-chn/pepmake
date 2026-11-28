import { chromium } from 'playwright';

const BASE = 'https://pepmake.com';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
page.on('request', (r) => { if (r.url().includes('/api/')) console.log('REQ', r.method(), r.url().replace(BASE, '')); });
page.on('response', async (r) => { if (r.url().includes('/api/')) console.log('RES', r.status(), r.url().replace(BASE, ''), (await r.text().catch(() => '')).slice(0, 200)); });

async function gate() {
  for (let i = 0; i < 4; i += 1) {
    const b = page.getByRole('button', { name: /21 or older/i }).first();
    if (await b.count() && await b.isVisible().catch(() => false)) { await b.click({ force: true }); await page.waitForTimeout(800); }
    else { await page.waitForTimeout(500); if (!(await b.count())) return; }
  }
}

await page.goto(BASE + '/products?ref=PARTNER-DEBUG', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
await gate();
const add = page.getByRole('button', { name: /add to cart/i }).first();
await add.scrollIntoViewIfNeeded().catch(() => {});
await add.click({ timeout: 8000 }).catch((e) => console.log('add click fail', e.message.split('\n')[0]));
await page.waitForTimeout(1200);
await page.goto(BASE + '/checkout', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
await gate();
console.log('url', page.url());
console.log('has #co-email', await page.locator('#co-email').count(), 'promo', await page.locator('#co-promo').inputValue().catch(() => 'none'));
await page.fill('#co-name', 'Debug Buyer');
await page.fill('#co-email', 'e2e.debug.' + Date.now().toString(36) + '@example.com');
await page.fill('#co-phone', '+1 555 010 2030');
await page.fill('#co-address', '350 5th Ave');
await page.fill('#co-postal', '10118');
const country = page.locator('input[autocomplete="country-name"]').first();
await country.click();
await country.fill('United States');
await page.waitForTimeout(400);
await page.getByRole('option', { name: /united states/i }).first().click().catch((e) => console.log('country fail', e.message.split('\n')[0]));
await page.waitForTimeout(600);
const boxes = await page.getByRole('checkbox').count();
console.log('checkboxes', boxes);
if (boxes) { await page.getByRole('checkbox').first().check({ force: true }).catch((e) => console.log('check fail', e.message.split('\n')[0])); }
console.log('continue btn count', await page.getByRole('button', { name: /^continue$/i }).count());
await page.getByRole('button', { name: /^continue$/i }).last().click();
await page.waitForTimeout(3000);
const text = (await page.locator('body').innerText()).slice(0, 600);
console.log('AFTER CONTINUE >>>', text.replace(/\n+/g, ' | '));
const yes = page.getByRole('button', { name: /yes/i }).first();
console.log('yes buttons', await page.getByRole('button', { name: /yes/i }).count());
if (await yes.count()) { await yes.click().catch((e) => console.log('yes fail', e.message.split('\n')[0])); await page.waitForTimeout(4000); }
console.log('FINAL >>>', (await page.locator('body').innerText()).slice(0, 400).replace(/\n+/g, ' | '));
await page.screenshot({ path: 'reports/partner-test/screens/debug-after-continue.png', fullPage: true });
await browser.close();
