import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'https://pepmake.com'
const OUT = path.resolve('reports')
const SHOTS = path.resolve('shots', 'mobile')
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com', 'connect.facebook.net', 'clarity.ms', 'hotjar']

function probe() {
  const vw = innerWidth
  const de = document.documentElement
  const vis = (el) => {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }
  const name = (el) => {
    let s = el.tagName.toLowerCase()
    if (el.id) s += '#' + el.id
    const c = Array.from(el.classList || []).filter(x => x && !/^(css|sc|jsx)-/.test(x)).slice(0, 2)
    if (c.length) s += '.' + c.join('.')
    return s
  }
  const txt = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60)
  const clipped = (el) => {
    let p = el.parentElement
    while (p && p !== de) {
      const cs = getComputedStyle(p)
      if (/(hidden|auto|scroll|clip)/.test(cs.overflowX) || /(hidden|auto|scroll|clip)/.test(cs.overflowY)) return true
      p = p.parentElement
    }
    return false
  }
  const over = []
  for (const el of document.body.getElementsByTagName('*')) {
    if (!vis(el)) continue
    const r = el.getBoundingClientRect()
    if (r.left + r.width > vw + 1 && !clipped(el)) over.push({ el: name(el), left: Math.round(r.left), right: Math.round(r.left + r.width), w: Math.round(r.width), text: txt(el) })
  }
  const taps = { under24: [], under44: [], total: 0 }
  for (const el of document.querySelectorAll('a[href], button, [role="button"], input, select, textarea, [onclick]')) {
    if (!vis(el)) continue
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue
    const r = el.getBoundingClientRect()
    const w = Math.round(r.width), h = Math.round(r.height)
    taps.total++
    if (w < 24 || h < 24) taps.under24.push({ el: name(el), w, h, text: txt(el) })
    else if (w < 44 || h < 44) taps.under44.push({ el: name(el), w, h, text: txt(el) })
  }
  return {
    vw, docW: de.scrollWidth, docH: de.scrollHeight,
    bodyOverflowX: getComputedStyle(document.body).overflowX,
    vpMeta: (document.querySelector('meta[name=viewport]') || {}).content || null,
    scrollLocked: /hidden/.test(getComputedStyle(document.body).overflow) || /hidden/.test(getComputedStyle(de).overflow),
    overflow: over.slice(0, 15), overflowCount: over.length,
    taps: { total: taps.total, under24: taps.under24.slice(0, 10), under24Count: taps.under24.length, under44: taps.under44.slice(0, 10), under44Count: taps.under44.length },
  }
}

const results = {}
const browser = await chromium.launch({ headless: true, channel: 'msedge' })

async function ctxFor(opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: 'en-US' }, opts || {}))
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  return ctx
}
async function pageFor(ctx, seed) {
  const p = await ctx.newPage()
  if (seed) await p.addInitScript((keys) => { try { for (const k of Object.keys(keys)) localStorage.setItem(k, keys[k]) } catch (e) {} }, seed)
  p.logs = []
  p.on('pageerror', e => p.logs.push('pageerror: ' + String(e.message).slice(0, 160)))
  p.on('console', m => { if (m.type() === 'error') p.logs.push('console: ' + m.text().slice(0, 160)) })
  return p
}
const seedAll = { pepmake_age_verified: '1', pepmake_cookie_consent: JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1 }) }

async function load(p, url, wait) {
  await p.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  try { await p.waitForLoadState('networkidle', { timeout: 8000 }) } catch (e) {}
  await p.waitForTimeout(wait == null ? 1200 : wait)
}

// 1. real blog post
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, seedAll)
  await load(p, '/blog/glp-1-research-peptides-buyers-guide', 1500)
  await p.evaluate(async () => { const s = Math.round(innerHeight * 0.8); let y = 0; let m = document.documentElement.scrollHeight; for (let i = 0; i < 40 && y < m; i++) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); y += s; m = document.documentElement.scrollHeight } scrollTo(0, 0) })
  await p.waitForTimeout(400)
  const m = await p.evaluate(probe)
  const typo = await p.evaluate(() => {
    const art = document.querySelector('article') || document.querySelector('.article-content') || document.querySelector('.blog-post')
    const info = { found: !!art, width: art ? Math.round(art.getBoundingClientRect().width) : 0 }
    if (art) {
      const pEl = art.querySelector('p')
      if (pEl) { const cs = getComputedStyle(pEl); info.pFont = cs.fontSize; info.pLine = cs.lineHeight; info.pColor = cs.color }
      const pre = art.querySelector('pre')
      if (pre) { const r = pre.getBoundingClientRect(); info.preW = Math.round(r.width); info.preScrollW = pre.scrollWidth }
    }
    return info
  })
  await p.screenshot({ path: path.join(SHOTS, 'blog-post.png') })
  results.blogPost = { metrics: m, typography: typo, errors: p.logs.slice(0, 5) }
  await ctx.close()
}

// 2. 404 fallback
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, seedAll)
  await load(p, '/definitely-not-a-real-page-xyz', 800)
  const m = await p.evaluate(probe)
  const body = await p.evaluate(() => ({ title: document.title, text: (document.body.innerText || '').slice(0, 200), hasApp: !!document.getElementById('root') }))
  await p.screenshot({ path: path.join(SHOTS, '404.png') })
  results.notFound = { metrics: m, body }
  await ctx.close()
}

// 3. header controls computed styles
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, seedAll)
  await load(p, '/', 1200)
  const controls = await p.evaluate(() => {
    const out = []
    for (const sel of ['.btn-menu-toggle-mobile', '.btn-search-nav', '.btn-theme-toggle', '.btn-cart-nav', '.lang-switcher-btn', '.logo']) {
      const el = document.querySelector(sel)
      if (!el) { out.push({ sel, missing: true }); continue }
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      out.push({ sel, w: Math.round(r.width), h: Math.round(r.height), minW: cs.minWidth, minH: cs.minHeight, width: cs.width, height: cs.height, padding: cs.padding, display: cs.display })
    }
    return out
  })
  results.headerControls = controls
  // mobile menu open
  const menuBtn = p.locator('.btn-menu-toggle-mobile').first()
  await menuBtn.click({ force: true })
  await p.waitForTimeout(700)
  const menu = await p.evaluate(probe)
  const menuEls = await p.evaluate(() => {
    const c = document.querySelector('.mobile-menu, .mobile-nav, .nav-mobile, .mobile-menu-panel')
    if (!c) return { found: false, classes: Array.from(document.querySelectorAll('header *')).map(e => e.className).filter(x => typeof x === 'string' && /mobile|drawer|menu/i.test(x)).slice(0, 8) }
    const cs = getComputedStyle(c)
    const r = c.getBoundingClientRect()
    return { found: true, cls: c.className, rect: { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, overflowY: cs.overflowY, zIndex: cs.zIndex }
  })
  await p.screenshot({ path: path.join(SHOTS, 'menu-open.png') })
  results.mobileMenu = { metrics: menu, container: menuEls }
  await ctx.close()
}

// 4. search modal
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, seedAll)
  await load(p, '/', 1200)
  await p.locator('.btn-search-nav').first().click({ force: true })
  await p.waitForTimeout(1500)
  const modal = await p.evaluate(probe)
  const box = await p.evaluate(() => {
    const c = document.querySelector('.search-modal, .search-overlay, .search-container, .search-modal-content')
    if (!c) return { found: false }
    const r = c.getBoundingClientRect()
    const cs = getComputedStyle(c)
    return { found: true, cls: c.className, w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), overflowY: cs.overflowY, maxH: cs.maxHeight }
  })
  await p.screenshot({ path: path.join(SHOTS, 'search-open.png') })
  results.searchModal = { metrics: modal, box }
  await ctx.close()
}

// 5. first visit: age gate + cookie
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, null)
  await load(p, '/', 1500)
  const gate = await p.evaluate(() => {
    const divs = Array.from(document.querySelectorAll('div[style*="position: fixed"]'))
    const g = divs.find(d => parseInt(getComputedStyle(d).zIndex) >= 1000)
    if (!g) return { found: false }
    const r = g.getBoundingClientRect()
    const btns = Array.from(g.querySelectorAll('button')).map(b => { const br = b.getBoundingClientRect(); return { text: (b.textContent || '').trim().slice(0, 40), w: Math.round(br.width), h: Math.round(br.height) } })
    const inner = g.firstElementChild ? g.firstElementChild.getBoundingClientRect() : null
    return { found: true, w: Math.round(r.width), h: Math.round(r.height), z: getComputedStyle(g).zIndex, btns, innerH: inner ? Math.round(inner.height) : 0 }
  })
  await p.screenshot({ path: path.join(SHOTS, 'agegate.png') })
  let gateAfter = null
  if (gate.found) {
    const idx = gate.btns && gate.btns.length > 1 ? 1 : 0
    const btn = p.locator('div[style*="position: fixed"] button').nth(idx)
    await btn.click({ force: true }).catch(() => {})
    await p.waitForTimeout(600)
    gateAfter = await p.evaluate(() => ({ gateGone: !Array.from(document.querySelectorAll('div[style*="position: fixed"]')).some(d => parseInt(getComputedStyle(d).zIndex) >= 1000), consentBanner: !!document.querySelector('.cookie-consent, .cookie-banner') }))
  }
  await p.waitForTimeout(2500)
  const banner = await p.evaluate(() => {
    const c = document.querySelector('.cookie-consent, .cookie-banner, [class*="cookie"]')
    if (!c) return { found: false }
    const r = c.getBoundingClientRect()
    const btns = Array.from(c.querySelectorAll('button')).map(b => { const br = b.getBoundingClientRect(); return { text: (b.textContent || '').trim().slice(0, 30), w: Math.round(br.width), h: Math.round(br.height) } })
    return { found: true, cls: c.className, left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight, btns }
  })
  await p.screenshot({ path: path.join(SHOTS, 'cookie-banner.png') })
  results.firstVisit = { ageGate: gate, gateAfter, cookieBanner: banner }
  await ctx.close()
}

// 6. checkout form
{
  const ctx = await ctxFor()
  const p = await pageFor(ctx, seedAll)
  await load(p, '/checkout', 1200)
  await p.waitForTimeout(800)
  const form = await p.evaluate(probe)
  const fields = await p.evaluate(() => Array.from(document.querySelectorAll('input, select, textarea')).map(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { name: el.name || el.id || el.type, w: Math.round(r.width), h: Math.round(r.height), font: cs.fontSize } }).slice(0, 20))
  await p.screenshot({ path: path.join(SHOTS, 'checkout.png') })
  results.checkout = { metrics: form, fields }
  await ctx.close()
}

await browser.close()
fs.writeFileSync(path.join(OUT, 'mobile-audit2.json'), JSON.stringify(results, null, 1))
console.log('DONE2')
