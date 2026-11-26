import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const out = {}
const probe = async (route, js) => { await p.goto(BASE + route, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1300); return p.evaluate(js) }
out.homeName = await probe('/', () => { const e = document.querySelector('.product-name.compact-title'); if (!e) return 'none'; const cs = getComputedStyle(e); return { display: cs.display, minH: cs.minHeight, h: Math.round(e.getBoundingClientRect().height), bodyClass: document.body.className } })
out.quality = await probe('/quality', () => { const e = document.querySelector('.scrubber-node-btn'); const cs = getComputedStyle(e); return { w: cs.width, h: cs.height, minW: cs.minWidth, minH: cs.minHeight, tagClass: document.body.className.slice(0, 80) } })
out.ship = await probe('/shipping', () => Array.from(document.querySelectorAll('*')).filter(e => !e.childElementCount && (e.textContent||'').trim().length > 1 && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.tagName + '|' + (e.className||'') + '@' + getComputedStyle(e).fontSize + '|th=' + !!e.closest('th') + '|closest=' + ((e.closest('[class]')?.className) || '').toString().slice(0, 40) + '|' + e.textContent.trim().slice(0, 12)).slice(0, 8))
out.article = await probe('/blog/bpc-157-vs-tb-500', () => Array.from(document.querySelectorAll('*')).filter(e => !e.childElementCount && (e.textContent||'').trim() === 'In Stock').map(e => e.tagName + '|' + (e.className||'') + '@' + getComputedStyle(e).fontSize + '|gp=' + ((e.parentElement?.className) || '').toString().slice(0, 40) + '|ggp=' + ((e.parentElement?.parentElement?.className) || '').toString().slice(0, 40)).slice(0, 4))
out.pdpdt = await probe('/products/bpc-157', () => Array.from(document.querySelectorAll('.identity-grid dt')).map(e => (e.textContent||'').trim().slice(0, 16) + '@' + getComputedStyle(e).fontSize).slice(0, 6))
await browser.close()
console.log(JSON.stringify(out, null, 1))
