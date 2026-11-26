import { chromium } from 'playwright'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const URL = 'https://pepmake.com/blog/glp-1-research-peptides-buyers-guide'
const b = await chromium.launch({ headless: true, channel: 'msedge' })
async function run(label, seed) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
  const p = await ctx.newPage()
  if (seed) await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, timestamp: Date.now(), version: 1 })) } catch (e) {} })
  let status = null
  p.on('response', r => { if (r.request().resourceType() === 'document') status = r.status() })
  let err = null
  try { await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 45000 }) } catch (e) { err = e.message.split('\n')[0] }
  await p.waitForTimeout(2500)
  const info = await p.evaluate(() => ({ vw: innerWidth, docW: document.documentElement.scrollWidth, title: document.title, text: (document.body.innerText || '').slice(0, 120).replace(/\s+/g, ' '), hasRoot: !!document.getElementById('root'), ageGate: document.documentElement.hasAttribute('data-age-gate') }))
  console.log(JSON.stringify({ label, status, err, info }))
  await p.screenshot({ path: 'shots/mobile/blog-' + label + '.png' })
  await ctx.close()
}
await run('clean', false)
await run('seeded', true)
await b.close()
