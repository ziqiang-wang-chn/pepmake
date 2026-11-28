import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'https://pepmake.com';
const RUN = Date.now().toString(36).toUpperCase();
const EMAIL = 'e2e.b2.' + RUN + '@example.com';
const PASS = 'E2e-B2-' + RUN;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
page.on('response', async (r) => {
  if (r.url().includes('/api/partner/login')) console.log('LOGIN', r.status(), (await r.text().catch(() => '')).slice(0, 200));
});

async function gate() {
  for (let i = 0; i < 4; i += 1) {
    const b = page.getByRole('button', { name: /21 or older/i }).first();
    if (await b.count() && await b.isVisible().catch(() => false)) { await b.click({ force: true }); await page.waitForTimeout(800); }
    else { await page.waitForTimeout(500); if (!(await b.count())) return; }
  }
}

await page.goto(BASE + '/signup', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
await gate();
await page.getByPlaceholder('Your name').fill('E2E B2 ' + RUN);
await page.getByPlaceholder('you@email.com').fill(EMAIL);
await page.getByPlaceholder('Create a secure login password').fill(PASS);
await page.getByPlaceholder('@yourhandle').fill('@e2e_b2_' + RUN.toLowerCase());
await page.getByRole('button', { name: /register as partner/i }).click();
await page.waitForTimeout(2500);
console.log('signup state:', (await page.locator('body').innerText()).match(/check your email[^\n]*/i)?.[0] || 'n/a');
await page.screenshot({ path: 'reports/partner-test/screens/b2-01-registered-pending.png', fullPage: true });

await page.goto(BASE + '/partner', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
await gate();
await page.locator('input[type="email"]').first().fill(EMAIL);
await page.locator('input[type="password"]').first().fill(PASS);
await page.getByRole('button', { name: /log ?in|sign ?in/i }).first().click();
await page.waitForTimeout(2500);
const token = await page.evaluate(() => localStorage.getItem('pepmake_partner_session'));
const body = (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 400);
console.log('session after pending login:', token);
console.log('page says:', body);
await page.screenshot({ path: 'reports/partner-test/screens/b2-02-pending-login-attempt.png', fullPage: true });
fs.writeFileSync('reports/partner-test/b2-result.json', JSON.stringify({ email: EMAIL, session: token, body }, null, 2));
await browser.close();
