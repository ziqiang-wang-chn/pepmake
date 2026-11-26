import { chromium } from 'playwright'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const b = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
const p = await ctx.newPage()
await p.goto('https://pepmake.com/blog', { waitUntil: 'domcontentloaded', timeout: 45000 })
await p.waitForTimeout(3500)
const links = await p.evaluate(() => Array.from(new Set(Array.from(document.querySelectorAll('a[href^="/blog/"]')).map(a => a.getAttribute('href')))))
const res = []
for (const href of links) {
  const r = await p.request.get('https://pepmake.com' + href)
  res.push({ href, status: r.status() })
}
console.log(JSON.stringify({ count: links.length, results: res }, null, 1))
await b.close()
