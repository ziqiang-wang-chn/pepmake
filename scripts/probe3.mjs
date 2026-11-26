import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const block = r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {})
const mk = async (w, h) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' }); await ctx.route('**/*', block); await ctx.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} }); return ctx }
const c390 = await mk(390, 844)
const p = await c390.newPage()
await p.goto(BASE + '/?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1500)
const out = await p.evaluate(() => Array.from(document.querySelectorAll('a[href]')).filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 44 && r.width >= 44 }).map(e => { const cs = getComputedStyle(e); const chain = []; let n = e.parentElement; while (n && chain.length < 3) { chain.push(n.tagName + '.' + (n.className || '').toString().slice(0, 34)); n = n.parentElement } return { t: (e.textContent || '').trim().slice(0, 18), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), display: cs.display, minH: cs.minHeight, chain: chain.join(' < '), cls: (e.className || '').toString() } }))
await c390.close()
const c320 = await mk(320, 640)
const q = await c320.newPage()
await q.goto(BASE + '/?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
await q.waitForTimeout(1500)
const narrow = await q.evaluate(() => Array.from(document.querySelectorAll('a[href],button')).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.width < 44 && r.height >= 44 }).map(e => { const chain = []; let n = e.parentElement; while (n && chain.length < 3) { chain.push(n.tagName + '.' + (n.className || '').toString().slice(0, 30)); n = n.parentElement } return { t: (e.textContent || '').trim().slice(0, 18), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), chain: chain.join(' < '), cls: (e.className || '').toString() } }))
await c320.close()
await browser.close()
console.log(JSON.stringify({ home: out.slice(0, 6), narrow: narrow.slice(0, 4) }, null, 1))
