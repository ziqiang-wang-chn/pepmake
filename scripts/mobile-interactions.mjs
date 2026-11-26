import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com', 'connect.facebook.net', 'clarity.ms', 'hotjar']
const OUT = path.resolve('reports')
const SHOTS = path.resolve('shots', 'mobile')
fs.mkdirSync(SHOTS, { recursive: true })

const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const out = {}

function measureScript() {
  const vw = innerWidth, vh = innerHeight
  const vis = (el) => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 }
  const nm = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = Array.from(el.classList || []).filter(x => x && !/^(css|sc|jsx)-/.test(x)).slice(0, 2); if (c.length) s += '.' + c.join('.'); return s }
  const txt = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50)
  const fixed = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' || !vis(el)) continue
    const r = el.getBoundingClientRect()
    fixed.push({ el: nm(el), z: cs.zIndex, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right), text: txt(el).slice(0, 40) })
  }
  const btns = []
  for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')) {
    if (!vis(el)) continue
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue
    const r = el.getBoundingClientRect()
    btns.push({ el: nm(el), w: Math.round(r.width), h: Math.round(r.height), text: txt(el), visible: true })
  }
  return { vw, vh, docW: document.documentElement.scrollWidth, fixed, btns, scrollLocked: /hidden/.test(getComputedStyle(document.body).overflow) }
}

async function newCtx(seed) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3, locale: 'en-US' })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  const p = await ctx.newPage()
  if (seed) await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, timestamp: Date.now(), version: 1 })) } catch (e) {} })
  return { ctx, p }
}
const goto = async (p, url, ms) => { await p.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 }); try { await p.waitForLoadState('networkidle', { timeout: 7000 }) } catch (e) {} await p.waitForTimeout(ms == null ? 1200 : ms) }

// A. age gate -> cookie banner
{
  const { ctx, p } = await newCtx(false)
  await goto(p, '/', 2000)
  const gate = await p.evaluate(measureScript)
  await p.screenshot({ path: path.join(SHOTS, 'a-agegate.png') })
  const confirm = p.locator('div[style*="position: fixed"] button').first()
  const ok = await confirm.isVisible().catch(() => false)
  if (ok) await confirm.click({ force: true }).catch(() => {})
  await p.waitForTimeout(2600)
  const after = await p.evaluate(measureScript)
  await p.screenshot({ path: path.join(SHOTS, 'a-cookie.png') })
  out.ageGate = { gate: gate.fixed.filter(f => parseInt(f.z) >= 1000), gateButtons: gate.btns.filter(b => b.text.includes('21')), clicked: ok }
  out.cookieBanner = { fixed: after.fixed, buttons: after.btns.filter(b => /accept|necessary|prefer|save|custom/i.test(b.text)) }
  await ctx.close()
}

// B. mobile menu drawer
{
  const { ctx, p } = await newCtx(true)
  await goto(p, '/products', 1400)
  await p.locator('.btn-menu-toggle-mobile').first().click({ force: true })
  await p.waitForTimeout(800)
  const menu = await p.evaluate(() => {
    const el = document.querySelector('.nav-menu.active') || document.querySelector('.nav-menu')
    const info = { found: !!el, scrollLocked: /hidden/.test(getComputedStyle(document.body).overflow) }
    if (!el) return info
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const links = Array.from(el.querySelectorAll('a')).map(a => { const ar = a.getBoundingClientRect(); return { t: (a.textContent || '').trim().slice(0, 30), w: Math.round(ar.width), h: Math.round(ar.height) } })
    const close = document.querySelector('.btn-drawer-close')
    const cr = close ? close.getBoundingClientRect() : null
    return { ...info, rect: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, overflowY: cs.overflowY, maxH: cs.maxHeight, links, close: cr ? { w: Math.round(cr.width), h: Math.round(cr.height) } : null, vw: innerWidth, vh: innerHeight }
  })
  await p.screenshot({ path: path.join(SHOTS, 'b-menu.png') })
  // navigate via menu
  const firstLink = p.locator('.nav-menu.active a').first()
  let navOK = false
  if (await firstLink.isVisible().catch(() => false)) {
    await firstLink.click({ force: true }).catch(() => {})
    await p.waitForTimeout(1500)
    navOK = await p.evaluate(() => !document.querySelector('.nav-menu.active'))
  }
  out.menu = { ...menu, navigated: navOK, urlAfter: p.url().replace(BASE, '') }
  await ctx.close()
}

// C. search modal
{
  const { ctx, p } = await newCtx(true)
  await goto(p, '/', 1200)
  await p.locator('.btn-search-nav').first().click({ force: true })
  await p.waitForTimeout(2200)
  const modal = await p.evaluate(() => {
    const fixedEls = Array.from(document.querySelectorAll('body *')).filter(el => { const cs = getComputedStyle(el); if (cs.position !== 'fixed') return false; const r = el.getBoundingClientRect(); return r.width > 300 && r.height > 200 })
    const res = { found: fixedEls.length > 0, vw: innerWidth, vh: innerHeight, scrollLocked: /hidden/.test(getComputedStyle(document.body).overflow) }
    if (!fixedEls.length) return res
    const el = fixedEls[0]
    const r = el.getBoundingClientRect()
    const input = el.querySelector('input')
    const ir = input ? input.getBoundingClientRect() : null
    const rows = Array.from(el.querySelectorAll('a')).slice(0, 8).map(a => { const ar = a.getBoundingClientRect(); return { t: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30), w: Math.round(ar.width), h: Math.round(ar.height) } })
    return { ...res, box: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, input: ir ? { w: Math.round(ir.width), h: Math.round(ir.height) } : null, rows }
  })
  await p.screenshot({ path: path.join(SHOTS, 'c-search.png') })
  out.search = modal
  await ctx.close()
}

// D. checkout with a product in cart
{
  const { ctx, p } = await newCtx(true)
  await goto(p, '/products/bpc-157', 1500)
  const addBtn = p.locator('button').filter({ hasText: /add to cart|add to bag|add/i }).first()
  const visible = await addBtn.isVisible().catch(() => false)
  if (visible) await addBtn.click({ force: true }).catch(() => {})
  await p.waitForTimeout(1500)
  await p.screenshot({ path: path.join(SHOTS, 'd-product-after-add.png') })
  await goto(p, '/checkout', 1800)
  const co = await p.evaluate(measureScript)
  const fields = await p.evaluate(() => Array.from(document.querySelectorAll('input, select, textarea')).filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 }).map(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { name: el.name || el.id || el.type, w: Math.round(r.width), h: Math.round(r.height), font: cs.fontSize } }))
  await p.screenshot({ path: path.join(SHOTS, 'd-checkout.png'), fullPage: false })
  out.checkout = { addedToCart: visible, docW: co.docW, vw: co.vw, scrollLocked: co.scrollLocked, fields: fields.slice(0, 15), btns: co.btns.filter(b => /place order|pay|submit/i.test(b.text)) }
  await ctx.close()
}

await browser.close()
fs.writeFileSync(path.join(OUT, 'mobile-interactions.json'), JSON.stringify(out, null, 1))
console.log(JSON.stringify(out, null, 1).slice(0, 6000))
