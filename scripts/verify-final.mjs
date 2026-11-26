import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const routes = ['/', '/products', '/products/bpc-157', '/quality', '/about', '/blog', '/blog/bpc-157-vs-tb-500', '/custom', '/checkout', '/faq', '/contact', '/terms', '/shipping', '/after-sales', '/category/longevity', '/es']
const lines = []
for (const r of routes) {
  await p.goto(BASE + r + (r.includes('?') ? '' : '?cb=' + Date.now()), { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1200)
  const res = await p.evaluate(() => {
    const tiny = [], small = []
    for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e)
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue
      const rect = e.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) continue
      const cls = typeof e.className === 'string' ? e.className.split(' ').filter(Boolean).slice(0, 2).join('.') : ''
      if (!e.childElementCount && (e.textContent || '').trim().length > 1 && parseFloat(cs.fontSize) < 12) tiny.push(cls + '@' + Math.round(parseFloat(cs.fontSize) * 10) / 10 + ':' + (e.textContent || '').trim().slice(0, 14))
      if (e.matches('button,a[href],[role="button"]') && cs.display !== 'inline' && (rect.height < 44 || rect.width < 44)) small.push(cls + '@' + Math.round(rect.width) + 'x' + Math.round(rect.height))
    }
    const agg = (arr) => { const m = new Map(); arr.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return Array.from(m.entries()).map(([k, n]) => k + (n > 1 ? ('*' + n) : '')) }
    return { docW: document.documentElement.scrollWidth, vw: innerWidth, tiny: agg(tiny).slice(0, 12), small: agg(small).slice(0, 8) }
  })
  lines.push(r + ' [' + res.vw + '/' + res.docW + '] tiny=' + JSON.stringify(res.tiny) + ' small=' + JSON.stringify(res.small))
}
await browser.close()
console.log(lines.join('\n'))
