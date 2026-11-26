import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
await p.goto(BASE, { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1500)
await p.locator('.btn-search-nav').first().click({ force: true })
await p.waitForTimeout(1500)
const out = await p.evaluate(() => {
  const inp = document.querySelector('input[type="text"], input[type="search"], input:not([type="hidden"])')
  if (!inp) return { found: false }
  const chain = []
  let el = inp
  for (let i = 0; i < 4 && el; i++) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); chain.push({ tag: el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : ''), w: Math.round(r.width), h: Math.round(r.height), pad: cs.padding, display: cs.display }) ; el = el.parentElement }
  const closeBtns = Array.from(document.querySelectorAll('button, [role="button"], a')).filter(b => /✕|×/.test(b.textContent || '')).map(b => { const r = b.getBoundingClientRect(); return { t: (b.textContent || '').trim().slice(0, 4), w: Math.round(r.width), h: Math.round(r.height) } })
  return { found: true, chain, closeBtns }
})
await browser.close()
console.log(JSON.stringify(out, null, 1))
