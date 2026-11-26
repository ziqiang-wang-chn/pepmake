import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
const p = await ctx.newPage()
await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const out = {}
await p.goto(BASE + '/blog/bpc-157-vs-tb-500', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(2500)
out.article = await p.evaluate(() => ({
  title: document.title,
  h1s: Array.from(document.querySelectorAll('h1')).map(h => (h.textContent || '').trim().slice(0, 70)),
  h2s: Array.from(document.querySelectorAll('h2')).map(h => (h.textContent || '').trim().slice(0, 50)).slice(0, 6),
  text: (document.body.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 900),
  path: location.pathname,
  hasArticleEl: !!document.querySelector('article, .blog-article, .article-body, .article-content'),
  articleCls: Array.from(document.querySelectorAll('[class*="article"]')).slice(0, 8).map(e => e.className.toString().slice(0, 60)),
}))
await p.screenshot({ path: 'shots/mobile/v-article-full.png', fullPage: true })
await p.goto(BASE + '/blog', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(2000)
out.list = await p.evaluate(() => {
  const rows = []
  for (const e of document.querySelectorAll('*')) {
    if (e.childElementCount || !(e.textContent || '').trim()) continue
    const fs = parseFloat(getComputedStyle(e).fontSize)
    if (fs < 12) rows.push({ t: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36), fs: Math.round(fs * 100) / 100, cls: (typeof e.className === 'string' ? e.className : '').slice(0, 40), tag: e.tagName })
  }
  return { count: rows.length, sample: rows.slice(0, 20) }
})
await browser.close()
console.log(JSON.stringify(out, null, 1))
