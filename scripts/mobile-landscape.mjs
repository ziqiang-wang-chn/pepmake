import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1,"version":1}') } catch (e) {} })
const out = {}
for (const r of ['/', '/products', '/products/bpc-157', '/checkout', '/blog']) {
  await p.goto(BASE + r, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1200)
  out[r] = await p.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: innerWidth, docH: document.documentElement.scrollHeight, vh: innerHeight, wide: Array.from(document.querySelectorAll('body *')).filter(el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 1 && (b.right > innerWidth + 1) && !/nav-menu|drawer|backdrop/.test(el.className || '') }).length, drawerCheck: 0 }))
}
await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1200)
await p.locator('.btn-menu-toggle-mobile').first().click({ force: true })
await p.waitForTimeout(800)
out.drawer = await p.evaluate(() => { const el = document.querySelector('.nav-menu.active'); if (!el) return { found: false }; const r = el.getBoundingClientRect(); return { found: true, h: Math.round(r.height), w: Math.round(r.width), scrollH: el.scrollHeight, clientH: el.clientHeight, overflowY: getComputedStyle(el).overflowY, vh: innerHeight } })
await p.screenshot({ path: 'shots/mobile/j-landscape-menu.png' })
await browser.close()
console.log(JSON.stringify(out, null, 1))
