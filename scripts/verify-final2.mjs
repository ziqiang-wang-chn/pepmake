import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const block = r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {})
const mk = async (w, h, skipPopups) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
  await ctx.route('**/*', block)
  if (skipPopups) await ctx.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
  return ctx
}
const scan = () => {
  const tiny = [], small = []
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e)
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue
    const rect = e.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) continue
    const cls = typeof e.className === 'string' ? e.className.split(' ').filter(Boolean).slice(0, 2).join('.') : ''
    if (!e.childElementCount && (e.textContent || '').trim().length > 1 && parseFloat(cs.fontSize) < 12 && e.closest('svg') === null) tiny.push(cls + '@' + Math.round(parseFloat(cs.fontSize) * 10) / 10 + ':' + (e.textContent || '').trim().slice(0, 14))
    if (e.matches('button,a[href],[role="button"]') && cs.display !== 'inline' && !e.closest('svg') && (rect.height < 44 || rect.width < 44)) small.push(cls + '@' + Math.round(rect.width) + 'x' + Math.round(rect.height))
  }
  const agg = arr => { const m = new Map(); arr.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return Array.from(m.entries()).map(([k, n]) => k + (n > 1 ? ('*' + n) : '')) }
  return { docW: document.documentElement.scrollWidth, vw: innerWidth, tiny: agg(tiny).slice(0, 10), small: agg(small).slice(0, 8) }
}
const lines = []
const routes = ['/', '/products', '/products/bpc-157', '/quality', '/about', '/blog', '/blog/bpc-157-vs-tb-500', '/custom', '/checkout', '/faq', '/contact', '/shipping', '/after-sales', '/category/longevity', '/es']
const ctx390 = await mk(390, 844, true)
const p390 = await ctx390.newPage()
for (const r of routes) {
  await p390.goto(BASE + r + (r.indexOf('?') < 0 ? '?cb=' + Date.now() : ''), { waitUntil: 'domcontentloaded' })
  await p390.waitForTimeout(1100)
  const res = await p390.evaluate(scan)
  lines.push('390 ' + r + ' [' + res.vw + '/' + res.docW + '] tiny=' + JSON.stringify(res.tiny) + ' small=' + JSON.stringify(res.small))
}
await ctx390.close()
const ctx320 = await mk(320, 640, true)
const p320 = await ctx320.newPage()
for (const r of ['/', '/products', '/blog', '/products/bpc-157', '/checkout']) {
  await p320.goto(BASE + r + '?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
  await p320.waitForTimeout(1100)
  const res = await p320.evaluate(scan)
  lines.push('320 ' + r + ' [' + res.vw + '/' + res.docW + '] tiny=' + JSON.stringify(res.tiny) + ' small=' + JSON.stringify(res.small))
}
await ctx320.close()
// fresh visitor: age gate + cookie copy
const ctxF = await mk(390, 844, false)
const pf = await ctxF.newPage()
await pf.goto(BASE + '/?fresh=' + Date.now(), { waitUntil: 'domcontentloaded' })
await pf.waitForTimeout(2600)
const fresh = await pf.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button')).filter(b => /21|under/i.test(b.textContent || ''))
  const gate = btns.map(b => { const r = b.getBoundingClientRect(); return (b.textContent || '').trim().slice(0, 22) + '@' + Math.round(r.width) + 'x' + Math.round(r.height) })
  const banner = document.querySelector('.cookie-consent-banner')
  const cs = banner ? getComputedStyle(banner) : null
  return {
    gate,
    gateZ: Array.from(document.querySelectorAll('div')).map(d => getComputedStyle(d).zIndex).filter(z => +z > 50000).slice(0, 3),
    cookieText: document.body.innerText.match(/We use cookies[^]*?details\./)?.[0]?.replace(/\s+/g, ' ').slice(0, 260) || null,
    cookieColor: cs ? cs.color : null, cookieBg: cs ? cs.backgroundColor : null,
  }
})
lines.push('FRESH ' + JSON.stringify(fresh))
// close gate, then cookie visible?
if (fresh.gate.length) { try { await pf.getByText(/I am 21 or older/i).first().click({ timeout: 4000 }); await pf.waitForTimeout(2600) } catch (e) { lines.push('gate click failed') } }
const afterGate = await pf.evaluate(() => {
  const banner = document.querySelector('.cookie-consent-banner')
  const btns = banner ? Array.from(banner.querySelectorAll('button,a')).map(b => { const r = b.getBoundingClientRect(); return (b.textContent || '').trim().slice(0, 18) + '@' + Math.round(r.width) + 'x' + Math.round(r.height) }) : null
  return { bannerVisible: !!banner, btns }
})
lines.push('AFTERGATE ' + JSON.stringify(afterGate))
await ctxF.close()
await browser.close()
console.log(lines.join('\n'))
