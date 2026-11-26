import { chromium } from 'playwright'
const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com']
const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const res = {}

// 1. 404
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true })
  const p = await ctx.newPage()
  const r = await p.goto(BASE + '/definitely-not-a-real-page', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(500)
  res.notFound = { status: r.status(), viewport: await p.evaluate(() => document.querySelector('meta[name=viewport]')?.content || null), docW: await p.evaluate(() => document.documentElement.scrollWidth), vw: await p.evaluate(() => innerWidth), hasLink: await p.locator('a').count() }
  await p.screenshot({ path: 'shots/mobile/v-404.png' })
  const r2 = await p.goto(BASE + '/blog/no-such-article-xyz', { waitUntil: 'domcontentloaded' })
  res.blogNotFound = { status: r2.status(), viewport: await p.evaluate(() => document.querySelector('meta[name=viewport]')?.content || null) }
  await ctx.close()
}

// 2. blog article
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
  const r = await p.goto(BASE + '/blog/bpc-157-vs-tb-500', { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1500)
  res.blogArticle = { status: r.status(), is1101: (await p.content()).includes('Error 1101'), hasRoot: await p.locator('#root').count(), docW: await p.evaluate(() => document.documentElement.scrollWidth), vw: await p.evaluate(() => innerWidth), h1: await p.locator('h1').first().textContent().catch(() => null), bodyLen: await p.evaluate(() => document.body.innerText.length), tiny: await p.evaluate(() => Array.from(document.querySelectorAll('*')).filter(e => e.childElementCount === 0 && (e.textContent || '').trim().length > 1 && parseFloat(getComputedStyle(e).fontSize) < 12).length) }
  await p.screenshot({ path: 'shots/mobile/v-blog-article.png', fullPage: false })
  await ctx.close()
}

// 3. header/footer/pdp targets
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
  await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200)
  const m = (sel) => p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }, sel)
  res.header = { search: await m('.btn-search-nav'), theme: await m('.btn-theme-toggle'), menu: await m('.btn-menu-toggle-mobile'), lang: await m('.lang-switcher-btn'), footer: await m('.footer-nav-link') }
  await p.goto(BASE + '/products/bpc-157', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500)
  res.pdp = { pack: await m('.pack-select'), add: await p.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find(x => /add to cart/i.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }), docW: await p.evaluate(() => document.documentElement.scrollWidth) }
  await ctx.close()
}

// 4. cookie banner + drawer at 320 and landscape
for (const [name, vp] of [['portrait320', { width: 320, height: 640 }], ['landscape', { width: 844, height: 390 }]]) {
  const ctx = await browser.newContext({ viewport: vp, userAgent: UA, isMobile: true, hasTouch: true })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1') } catch (e) {} })
  await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3200)
  res['cookie_' + name] = await p.evaluate(() => {
    const el = document.querySelector('.cookie-consent-banner')
    if (!el) return { found: false }
    const r = el.getBoundingClientRect()
    const pEl = el.querySelector('p')
    const btn = Array.from(el.querySelectorAll('button')).map(b => { const br = b.getBoundingClientRect(); return { t: (b.textContent || '').trim().slice(0, 18), w: Math.round(br.width), h: Math.round(br.height) } })
    return { found: true, w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, color: pEl ? getComputedStyle(pEl).color : null, btn }
  })
  await p.screenshot({ path: 'shots/mobile/v-cookie-' + name + '.png' })
  // drawer
  await p.locator('.btn-menu-toggle-mobile').first().click({ force: true })
  await p.waitForTimeout(700)
  res['drawer_' + name] = await p.evaluate(() => {
    const el = document.querySelector('.nav-menu.active'); if (!el) return { found: false }
    const r = el.getBoundingClientRect()
    const last = Array.from(el.querySelectorAll('a,button')).slice(-1)[0]
    return { found: true, h: Math.round(r.height), scrollH: el.scrollHeight, clientH: el.clientHeight, overflowY: getComputedStyle(el).overflowY, canScroll: el.scrollHeight > el.clientHeight, lastText: last ? (last.textContent || '').trim().slice(0, 20) : null, cookieHidden: !document.querySelector('.cookie-consent-banner') || getComputedStyle(document.querySelector('.cookie-consent-banner')).visibility === 'hidden' }
  })
  await p.screenshot({ path: 'shots/mobile/v-drawer-' + name + '.png' })
  await ctx.close()
}

// 5. blog list fonts
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"timestamp":1}') } catch (e) {} })
  await p.goto(BASE + '/blog', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800)
  res.blogList = await p.evaluate(() => ({ tiny: Array.from(document.querySelectorAll('*')).filter(e => e.childElementCount === 0 && (e.textContent || '').trim().length > 1 && parseFloat(getComputedStyle(e).fontSize) < 12).length, excerpt: (() => { const e = document.querySelector('.blog-article-excerpt'); return e ? getComputedStyle(e).fontSize : null })() }))
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify(res, null, 1))
