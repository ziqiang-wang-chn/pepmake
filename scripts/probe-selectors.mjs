import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const out = {}
const probe = async (route, js) => { await p.goto(BASE + route, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200); return p.evaluate(js) }
out.home = await probe('/', () => Array.from(document.querySelectorAll('a[href],button')).filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 44 }).map(e => e.tagName + '|' + (e.className||'') + '|' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + '|' + (e.closest('[class]')?.className || '').toString().slice(0, 50) + '|' + (e.textContent||'').trim().slice(0, 24)).slice(0, 12))
out.pdp = await probe('/products/bpc-157', () => ({ tables: Array.from(document.querySelectorAll('table')).map(t => t.className + ' th=' + Array.from(t.querySelectorAll('th')).map(x => x.className + '/' + getComputedStyle(x).fontSize).slice(0, 4).join(',')), small: Array.from(document.querySelectorAll('th,td,span,dt,dd')).filter(e => parseFloat(getComputedStyle(e).fontSize) < 12 && (e.textContent||'').trim()).map(e => e.tagName + '|' + (e.className||'') + '|' + (e.closest('[class]')?.className||'').toString().slice(0, 40)).slice(0, 10) }))
out.ship = await probe('/shipping', () => Array.from(document.querySelectorAll('th')).map(e => e.className + '|' + getComputedStyle(e).fontSize + '|' + (e.closest('table')?.className || '')).slice(0, 8))
out.blog = await probe('/blog/bpc-157-vs-tb-500', () => Array.from(document.querySelectorAll('.blog-related-row .pill, .press-disclaimer')).map(e => e.className + '|' + getComputedStyle(e).fontSize + '|' + Array.from(e.querySelectorAll('*')).map(x => x.tagName + '.' + x.className + '@' + getComputedStyle(x).fontSize).join(';')).slice(0, 6))
out.quality = await probe('/quality', () => Array.from(document.querySelectorAll('.scrubber-node-btn')).slice(0, 1).map(e => { let n = e, chain = []; while (n && chain.length < 4) { chain.push(n.tagName + '.' + (n.className || '').toString().slice(0, 30)); n = n.parentElement } return chain.join(' < ') + ' | w=' + Math.round(e.getBoundingClientRect().width) + ' cs=' + getComputedStyle(e).width + ' minw=' + getComputedStyle(e).minWidth }))
await browser.close()
console.log(JSON.stringify(out, null, 1))
