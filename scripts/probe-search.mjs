import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
const net = []
p.on('response', r => { if (/\/api\//.test(r.url())) net.push({ u: r.url().replace(BASE, '').slice(0, 80), s: r.status() }) })
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1,"version":1}') } catch (e) {} })
await p.goto(BASE, { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1500)
const hasSearchBtn = await p.locator('.btn-search-nav').count()
const res = { hasSearchBtn, steps: [] }
if (hasSearchBtn) {
  await p.locator('.btn-search-nav').first().click({ force: true })
  await p.waitForTimeout(1200)
  const input = p.locator('input[type="text"], input[type="search"], input:not([type])').first()
  await input.click({ force: true })
  await input.type('bpc', { delay: 120 })
  await p.waitForTimeout(2500)
  res.afterType = await p.evaluate(() => {
    const el = Array.from(document.querySelectorAll('body *')).find(x => { const cs = getComputedStyle(x); if (cs.position !== 'fixed') return false; const r = x.getBoundingClientRect(); return r.width > 300 && r.height > 200 && /search/i.test(x.textContent || '') })
    if (!el) return { found: false }
    return { found: true, text: (el.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 700) }
  })
  await p.screenshot({ path: 'shots/mobile/h-search-bpc.png' })
  await p.keyboard.press('Escape')
  await p.waitForTimeout(500)
  res.escClosed = await p.evaluate(() => !Array.from(document.querySelectorAll('body *')).some(x => { const cs = getComputedStyle(x); if (cs.position !== 'fixed') return false; const r = x.getBoundingClientRect(); return r.width > 300 && r.height > 200 && /search/i.test(x.textContent || '') }))
}
res.net = net
await browser.close()
console.log(JSON.stringify(res, null, 1))
