import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' })
await ctx.route('**/*', r => /googletagmanager|google-analytics|cloudflareinsights|doubleclick/.test(r.request().url()) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
await ctx.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
const p = await ctx.newPage()
await p.goto('https://pepmake.com/?cb=' + Date.now(), { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(2200)
const el = await p.$('.home-feedback-card')
if (el) { await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await el.screenshot({ path: 'shots/mobile/s320-feedback.png' }) }
await browser.close()
console.log('ok')
