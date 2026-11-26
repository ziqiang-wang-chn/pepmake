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
const out = await p.evaluate(() => {
  const el = Array.from(document.querySelectorAll('div')).find(x => /Cookie Consent/.test(x.textContent || '') && /fixed/.test(getComputedStyle(x).position))
  if (!el) return { found: false }
  const res = []
  for (const t of el.querySelectorAll('p, span, a, h4')) {
    const own = Array.from(t.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ')
    if (!own) continue
    const cs = getComputedStyle(t)
    res.push({ tag: t.tagName, text: own.slice(0, 40), fs: cs.fontSize, color: cs.color, opacity: cs.opacity, parentOpacity: getComputedStyle(t.parentElement).opacity, weight: cs.fontWeight })
  }
  return { found: true, items: res }
})
await browser.close()
console.log(JSON.stringify(out, null, 1))
