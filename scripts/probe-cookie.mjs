import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1') } catch (e) {} })
await p.goto(BASE, { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(3200)
const info = await p.evaluate(() => {
  const el = Array.from(document.querySelectorAll('div')).find(x => /Cookie Consent/.test(x.textContent || '') && /fixed/.test(getComputedStyle(x).position))
  if (!el) return { found: false }
  const r = el.getBoundingClientRect()
  const texts = Array.from(el.querySelectorAll('p,span,h1,h2,h3,h4,div')).filter(t => t.childElementCount === 0 && (t.textContent || '').trim()).slice(0, 12).map(t => { const cs = getComputedStyle(t); const tr = t.getBoundingClientRect(); return { tag: t.tagName, text: (t.textContent || '').trim().slice(0, 46), fs: cs.fontSize, color: cs.color, h: Math.round(tr.height) } })
  const bg = getComputedStyle(el).backgroundColor
  return { found: true, bg, box: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }, texts }
})
let expanded = null
const cust = p.locator('button').filter({ hasText: /Customize preferences/i }).first()
if (await cust.isVisible().catch(() => false)) {
  await cust.click({ force: true })
  await p.waitForTimeout(900)
  expanded = await p.evaluate(() => {
    const el = Array.from(document.querySelectorAll('div')).find(x => /Cookie Consent/.test(x.textContent || '') && /fixed/.test(getComputedStyle(x).position))
    if (!el) return { found: false }
    const r = el.getBoundingClientRect()
    return { box: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }, text: (el.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 500) }
  })
  await p.screenshot({ path: 'shots/mobile/i-cookie-prefs.png' })
}
await browser.close()
console.log(JSON.stringify({ info, expanded }, null, 1))
