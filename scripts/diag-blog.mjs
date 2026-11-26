import { chromium } from 'playwright'
import fs from 'node:fs'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const b = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
const p = await ctx.newPage()
const logs = []
p.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 300)))
p.on('pageerror', e => logs.push('pageerror: ' + String(e.message).slice(0, 300)))
p.on('response', r => { if (r.status() >= 400) logs.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 160)) })
await p.goto('https://pepmake.com/blog/retatrutide-triple-agonist-guide', { waitUntil: 'domcontentloaded', timeout: 45000 })
await p.waitForTimeout(4000)
const info = await p.evaluate(() => ({
  url: location.href,
  title: document.title,
  vw: innerWidth,
  docW: document.documentElement.scrollWidth,
  h: document.documentElement.scrollHeight,
  vpMeta: (document.querySelector('meta[name=viewport]') || {}).content || null,
  htmlAttrs: document.documentElement.getAttributeNames().map(a => a + '=' + String(document.documentElement.getAttribute(a)).slice(0, 60)),
  bodyText: (document.body.innerText || '').slice(0, 300),
  bodyChildren: document.body.children.length,
  rootHTML: (document.getElementById('root') ? document.getElementById('root').innerHTML.slice(0, 300) : 'NO #root'),
}))
fs.mkdirSync('shots/mobile', { recursive: true })
await p.screenshot({ path: 'shots/mobile/blog-post-diagnostic.png', fullPage: false })
fs.writeFileSync('reports/blog-post-diagnostic.json', JSON.stringify({ info, logs }, null, 1))
console.log(JSON.stringify({ info, logs: logs.slice(0, 12) }, null, 1))
await b.close()
