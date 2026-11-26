import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com', 'connect.facebook.net', 'clarity.ms', 'hotjar']
const SHOTS = path.resolve('shots', 'mobile')
fs.mkdirSync(SHOTS, { recursive: true })

const browser = await chromium.launch({ headless: true, channel: 'msedge' })

async function ctxFor(w, hgt) {
  const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: 'en-US' })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', '{"necessary":true,"analytics":false,"marketing":false,"timestamp":1,"version":1}') } catch (e) {} })
  return { ctx, p }
}

const measure = () => {
  const vw = innerWidth, vh = innerHeight
  const vis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 }
  const nm = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = Array.from(el.classList || []).filter(x => x && !/^(css|sc|jsx)-/.test(x)).slice(0, 2); if (c.length) s += '.' + c.join('.'); return s }
  const txt = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const small = [], tiny = [], wide = [], inputs = [], fonts = {}
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (r.right > vw + 1 || r.left < -1) wide.push({ el: nm(el), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) })
    const fs2 = parseFloat(cs.fontSize)
    if (el.childElementCount === 0 && (el.textContent || '').trim().length > 1) {
      fonts[Math.round(fs2 * 10) / 10] = (fonts[Math.round(fs2 * 10) / 10] || 0) + 1
      if (fs2 < 12) tiny.push({ el: nm(el), fs: fs2, text: txt(el) })
    }
    if (el.matches('input,select,textarea')) inputs.push({ el: nm(el), type: el.type || el.tagName, h: Math.round(r.height), fs: cs.fontSize, w: Math.round(r.width) })
    if (el.matches('button,a[href],[role="button"],input[type="checkbox"],input[type="radio"]')) {
      if (el.tagName === 'A' && cs.display === 'inline') continue
      if (r.height < 44 || r.width < 44) small.push({ el: nm(el), w: Math.round(r.width), h: Math.round(r.height), text: txt(el) })
    }
  }
  return { vw, vh, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, smallTargets: small.length, smallSample: small.slice(0, 14), tinyCount: tiny.length, tinySample: tiny.slice(0, 10), wide: wide.slice(0, 10), inputs, fonts }
}

const goto = async (p, url) => { await p.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 }); try { await p.waitForLoadState('networkidle', { timeout: 7000 }) } catch (e) {} await p.waitForTimeout(900) }

const out = { search: {}, drawer: {}, pages: {} }

// E. search modal typing
{
  const { ctx, p } = await ctxFor(390, 844)
  await goto(p, '/')
  await p.locator('.btn-search-nav').first().click({ force: true })
  await p.waitForTimeout(1500)
  const inp = p.locator('input').filter({ hasNot: p.locator('[type="hidden"]') })
  const n = await inp.count()
  let typed = false
  for (let i = 0; i < n; i++) {
    const el = inp.nth(i)
    const info = await el.evaluate(e => ({ r: e.getBoundingClientRect(), t: e.type, ph: e.placeholder })).catch(() => null)
    if (info && info.r.width > 100 && info.r.height > 0) { await el.fill('bpc-157').catch(() => {}); typed = true; break }
  }
  await p.waitForTimeout(1800)
  out.search = await p.evaluate(() => {
    const el = Array.from(document.querySelectorAll('body *')).find(x => { const cs = getComputedStyle(x); if (cs.position !== 'fixed') return false; const r = x.getBoundingClientRect(); return r.width > 300 && r.height > 200 && /search/i.test(x.textContent || '') })
    const info = { typed: true, vw: innerWidth }
    if (!el) return info
    const input = el.querySelector('input')
    const ir = input ? input.getBoundingClientRect() : null
    const ic = input ? getComputedStyle(input) : null
    const rows = Array.from(el.querySelectorAll('a,button,[role="option"],li')).filter(a => { const r = a.getBoundingClientRect(); return r.height > 0 }).slice(0, 10).map(a => { const ar = a.getBoundingClientRect(); return { t: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 34), w: Math.round(ar.width), h: Math.round(ar.height) } })
    const closeBtn = Array.from(el.querySelectorAll('button,[role="button"]')).map(b => { const r = b.getBoundingClientRect(); return { t: (b.textContent || '').trim().slice(0, 12), w: Math.round(r.width), h: Math.round(r.height) } }).filter(b => b.w > 0).slice(0, 6)
    const box = el.getBoundingClientRect()
    return { ...info, box: { l: Math.round(box.left), t: Math.round(box.top), w: Math.round(box.width), h: Math.round(box.height) }, input: ir ? { w: Math.round(ir.width), h: Math.round(ir.height), fs: ic.fontSize } : null, rows, closeBtn }
  })
  await p.screenshot({ path: path.join(SHOTS, 'e-search-typed.png') })
  await ctx.close()
}

// F. drawer overflow / scroll
{
  const { ctx, p } = await ctxFor(320, 640)
  await goto(p, '/')
  await p.locator('.btn-menu-toggle-mobile').first().click({ force: true })
  await p.waitForTimeout(900)
  out.drawer = await p.evaluate(() => {
    const el = document.querySelector('.nav-menu.active')
    if (!el) return { found: false }
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return { found: true, w: Math.round(r.width), h: Math.round(r.height), scrollH: el.scrollHeight, clientH: el.clientHeight, overflowY: cs.overflowY, docW: document.documentElement.scrollWidth, vw: innerWidth, rightEdge: Math.round(r.right), items: Array.from(el.querySelectorAll('a,button')).map(a => { const ar = a.getBoundingClientRect(); return { t: (a.textContent || '').trim().slice(0, 26), h: Math.round(ar.height), visible: ar.top < innerHeight && ar.bottom > 0 } }) }
  })
  await p.screenshot({ path: path.join(SHOTS, 'f-drawer-320.png') })
  await ctx.close()
}

// G. key pages at 320 & 390
const routes = ['/', '/products', '/products/bpc-157', '/custom', '/checkout', '/blog', '/faq', '/contact', '/quality', '/about', '/es/']
for (const w of [390, 320]) {
  const { ctx, p } = await ctxFor(w, w === 320 ? 640 : 844)
  for (const r of routes) {
    await goto(p, r)
    const m = await p.evaluate(measure)
    out.pages[r + ' @' + w] = { docW: m.docW, vw: m.vw, wide: m.wide, smallTargets: m.smallTargets, smallSample: m.smallSample, tinyCount: m.tinyCount, tinySample: m.tinySample, inputs: m.inputs.filter(i => parseFloat(i.fs) < 16), fonts: m.fonts }
    if (w === 390 && (r === '/' || r === '/products/bpc-157')) await p.screenshot({ path: path.join(SHOTS, 'g' + r.replace(/\W+/g, '_') + '.png') })
  }
  await ctx.close()
}

await browser.close()
fs.writeFileSync(path.resolve('reports', 'mobile-extra.json'), JSON.stringify(out, null, 1))
console.log(JSON.stringify({ search: out.search, drawer: out.drawer, pageKeys: Object.keys(out.pages).length }))
