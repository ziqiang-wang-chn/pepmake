import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1,"version":1}') } catch (e) {} })
await p.goto(BASE + '/blog', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(2500)
const info = await p.evaluate(() => {
  const cards = Array.from(document.querySelectorAll('a')).filter(a => /\/blog\//.test(a.getAttribute('href') || ''))
  const first = cards[0]
  const fr = first ? first.getBoundingClientRect() : null
  const head = document.querySelector('h1')
  return {
    blogLinks: cards.length,
    links: cards.slice(0, 8).map(a => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), w: Math.round(r.width), h: Math.round(r.height), text: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50) } }),
    first: first ? { w: Math.round(fr.width), h: Math.round(fr.height) } : null,
    h1: head ? { fs: getComputedStyle(head).fontSize, text: head.textContent.trim().slice(0, 60) } : null,
    pagination: Array.from(document.querySelectorAll('button')).map(b => (b.textContent || '').trim()).filter(t => t).slice(0, 10),
    docH: document.documentElement.scrollHeight,
  }
})
await p.screenshot({ path: 'shots/mobile/h-blog-list.png' })
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
await p.waitForTimeout(1200)
const bottom = await p.evaluate(() => ({ blogLinks: Array.from(document.querySelectorAll('a')).filter(a => /\/blog\//.test(a.getAttribute('href') || '')).length, docH: document.documentElement.scrollHeight }))
await browser.close()
console.log(JSON.stringify({ info, bottom }, null, 1))
