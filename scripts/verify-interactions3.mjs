import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const block = r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {})
const out = {}
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', block)
await ctx.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1') } catch (e) {} })
const p = await ctx.newPage()
await p.goto(BASE + '/?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(2600)
out.cookieBefore = await p.evaluate(() => { const b = document.querySelector('.cookie-consent-banner'); return b ? Math.round(b.getBoundingClientRect().height) : 0 })
await p.locator('.btn-menu-toggle-mobile').click()
await p.waitForTimeout(800)
out.drawer = await p.evaluate(() => {
  const m = document.querySelector('.nav-menu.active')
  const b = document.querySelector('.cookie-consent-banner')
  const shown = b ? getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0 && getComputedStyle(b).visibility !== 'hidden' : false
  const links = m ? Array.from(m.querySelectorAll('a')).map(a => Math.round(a.getBoundingClientRect().height)) : []
  return { open: !!m, h: m ? Math.round(m.clientHeight) : 0, sh: m ? m.scrollHeight : 0, oy: m ? getComputedStyle(m).overflowY : null, bannerShown: shown, linkHeights: links.slice(0, 8) }
})
try { await p.locator('.btn-drawer-close').first().click({ timeout: 5000 }) } catch (e) { await p.keyboard.press('Escape') }
await p.waitForTimeout(600)
out.afterClose = await p.evaluate(() => !!document.querySelector('.nav-menu.active'))
await ctx.close()
const ctxL = await browser.newContext({ viewport: { width: 844, height: 390 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctxL.route('**/*', block)
await ctxL.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1') } catch (e) {} })
const pl = await ctxL.newPage()
await pl.goto(BASE + '/?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
await pl.waitForTimeout(2600)
out.landscape = await pl.evaluate(() => { const b = document.querySelector('.cookie-consent-banner'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), vh: innerHeight } })
await ctxL.close()
await browser.close()
console.log(JSON.stringify(out, null, 1))
