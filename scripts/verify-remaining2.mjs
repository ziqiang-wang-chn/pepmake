import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const routes = ['/blog/bpc-157-vs-tb-500', '/custom', '/checkout', '/faq', '/contact', '/terms', '/privacy', '/shipping', '/after-sales', '/category/longevity', '/es', '/signup', '/partner', '/blog/888']
const out = {}
for (const r of routes) {
  await p.goto(BASE + r, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1300)
  out[r] = await p.evaluate(() => {
    const tiny = [], small = []
    for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e)
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue
      const rect = e.getBoundingClientRect()
      if (rect.width < 1 || rect.height < 1) continue
      const cls = typeof e.className === 'string' ? e.className.split(' ').filter(Boolean).slice(0, 2).join('.') : ''
      if (!e.childElementCount && (e.textContent || '').trim().length > 1 && parseFloat(cs.fontSize) < 12) tiny.push({ fs: Math.round(parseFloat(cs.fontSize) * 100) / 100, cls, tag: e.tagName, t: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26) })
      if (e.matches('button,a[href],[role="button"]') && cs.display !== 'inline' && (rect.height < 44 || rect.width < 44)) small.push({ cls, w: Math.round(rect.width), h: Math.round(rect.height), t: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) })
    }
    const u = (arr, key) => { const m = new Map(); arr.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, { ...x, n: 1 }); else m.get(k).n++ }); return Array.from(m.values()) }
    return { tiny: u(tiny, x => x.cls + '|' + x.fs).sort((a, b) => a.fs - b.fs), small: u(small, x => x.cls + '|' + x.w + '|' + x.h).sort((a, b) => b.n - a.n).slice(0, 8) }
  })
}
await browser.close()
console.log(JSON.stringify(out, null, 1))
