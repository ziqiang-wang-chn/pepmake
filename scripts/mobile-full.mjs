import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = 'https://pepmake.com'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com', 'connect.facebook.net', 'clarity.ms', 'hotjar']
const OUT = path.resolve('reports')
const SHOTS = path.resolve('shots', 'mobile')
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })

const STATIC = ['/', '/custom', '/quality', '/contact', '/faq', '/blog', '/about', '/checkout', '/partner', '/signup', '/terms', '/privacy', '/shipping', '/after-sales', '/feedback', '/bossx', '/blogadm']
const PRODUCTS = ['/products/bpc-157', '/products/retatrutide', '/products/semaglutide', '/products/nad-plus', '/products/glow-blend', '/products/vitamin-b-12', '/products/5-amino-1-mq', '/products/adamax', '/products/adipotide', '/products/ahk-cu', '/products/aod-9604', '/products/ara-290', '/products/bacteriostatic-water', '/products/bpc-157-plus-tb-500-blend', '/products/cagrilintide', '/products/cartalax', '/products/cjc-1295-no-dac', '/products/cjc-1295-with-dac', '/products/cortagen', '/products/dsip', '/products/epitalon', '/products/ghk-cu', '/products/ghrp-2', '/products/humanin', '/products/igf-1-lr-3', '/products/ipamorelin', '/products/kisspeptin-10', '/products/kpv', '/products/ll-37', '/products/mazdutide', '/products/melanotan-ii', '/products/mots-c', '/products/oxytocin', '/products/pt-141', '/products/selank', '/products/semax', '/products/sermorelin', '/products/snap-8', '/products/ss-31', '/products/survodutide', '/products/tb-500', '/products/tesamorelin', '/products/thymalin', '/products/thymosin-alpha-1', '/products/tirzepatide', '/products/vip']
const CATEGORIES = ['/category/antimicrobial-research', '/category/antioxidant-research', '/category/copper-peptide-research', '/category/dermal-research', '/category/glp-1-research', '/category/growth-hormone-research', '/category/hormone-research', '/category/lab-supplies', '/category/longevity-research', '/category/melanocortin-research', '/category/metabolic-research', '/category/mitochondrial-research', '/category/neuropeptide-research', '/category/nootropic-research', '/category/research-blends', '/category/tissue-repair-research']
const ES = ['/es', '/es/products', '/es/custom', '/es/quality', '/es/blog', '/es/faq', '/es/contact', '/es/about', '/es/shipping', '/es/after-sales', '/es/feedback', '/es/partner', '/es/signup', '/es/terms', '/es/privacy', '/es/category/glp-1-research', '/es/category/dermal-research']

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
  const clippedBy = (el) => {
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
    if (r.left + r.width > vw + 1 && !clippedBy(el)) over.push({ el: name(el), right: Math.round(r.left + r.width), w: Math.round(r.width), text: txt(el) })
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
  const trunc = []
  for (const el of document.body.getElementsByTagName('*')) {
    if (!vis(el)) continue
    const cs = getComputedStyle(el)
    if (!/(hidden|clip)/.test(cs.overflowX + cs.overflow)) continue
    if (el.scrollWidth > el.clientWidth + 4 && (el.textContent || '').trim().length > 1 && el.children.length === 0) {
      trunc.push({ el: name(el), sw: el.scrollWidth, cw: el.clientWidth, text: txt(el) })
    }
  }
  const small = []
  const seen = new Set()
  const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let n
  while ((n = w2.nextNode())) {
    const el = n.parentElement
    if (!el || seen.has(el)) continue
    const t = (n.textContent || '').trim()
    if (t.length < 2 || !vis(el)) continue
    seen.add(el)
    const fs = parseFloat(getComputedStyle(el).fontSize)
    if (fs < 12) small.push({ el: name(el), px: Math.round(fs * 10) / 10, text: t.slice(0, 50) })
  }
  const minTap = taps.under24.concat(taps.under44).reduce((m, t) => Math.min(m, t.w, t.h), 999)
  return {
    vw, docW: de.scrollWidth, docH: de.scrollHeight,
    hasMenuBtn: !!document.querySelector('.btn-menu-toggle-mobile'),
    headerH: (document.querySelector('header') ? Math.round(document.querySelector('header').getBoundingClientRect().height) : 0),
    overflow: over.slice(0, 12), overflowCount: over.length,
    taps: { total: taps.total, under24: taps.under24.slice(0, 8), under24Count: taps.under24.length, under44: taps.under44.slice(0, 8), under44Count: taps.under44.length },
    minTap,
    trunc: trunc.slice(0, 8), truncCount: trunc.length,
    smallFonts: small.slice(0, 6), smallFontCount: small.length,
  }
}

async function autoScroll(p) {
  await p.evaluate(async () => {
    const s = Math.round(innerHeight * 0.9)
    let y = 0
    let m = document.documentElement.scrollHeight
    for (let i = 0; i < 30 && y < m; i++) { scrollTo(0, y); await new Promise(r => setTimeout(r, 70)); y += s; m = document.documentElement.scrollHeight }
    scrollTo(0, 0)
    await new Promise(r => setTimeout(r, 250))
  })
}

const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const results = []
const SHOT_FOR = new Set(['/', '/products', '/products/bpc-157', '/category/glp-1-research', '/blog', '/checkout', '/es', '/es/products'])

async function sweep(width, height, routes, shots) {
  const ctx = await browser.newContext({ viewport: { width, height }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: width === 390 ? 3 : 2, locale: 'en-US' })
  await ctx.route('**/*', r => BLOCK.some(b => r.request().url().includes(b)) ? r.abort().catch(() => {}) : r.continue().catch(() => {}))
  for (const route of routes) {
    const p = await ctx.newPage()
    await p.addInitScript(() => { try { localStorage.setItem('pepmake_age_verified', '1'); localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, timestamp: Date.now(), version: 1 })) } catch (e) {} })
    const errs = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)))
    let m = null, err = null
    try {
      await p.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 45000 })
      try { await p.waitForLoadState('networkidle', { timeout: 7000 }) } catch (e) {}
      await autoScroll(p)
      m = await p.evaluate(probe)
      if (shots && SHOT_FOR.has(route)) await p.screenshot({ path: path.join(SHOTS, (route === '/' ? 'home' : route.replace(/\//g, '_')) + '_' + width + '.png') })
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 150) }
    results.push({ width, route, m, err, errs: errs.slice(0, 3) })
    await p.close()
    process.stdout.write('.')
  }
  await ctx.close()
}

await sweep(390, 844, STATIC.concat(PRODUCTS, CATEGORIES, ES), true)
await sweep(320, 640, STATIC.concat(['/products/bpc-157', '/products/retatrutide'], CATEGORIES, ['/es', '/es/products', '/es/category/glp-1-research']), false)
await browser.close()

fs.writeFileSync(path.join(OUT, 'mobile-full.json'), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 1))
const bad = results.filter(r => r.err || !r.m || r.m.overflowCount > 0 || r.m.docW > r.width)
const md = ['# Full mobile sweep', '', 'routes: ' + results.length, '', '## Problems', '']
for (const r of bad) {
  md.push('### ' + r.width + ' ' + r.route + (r.err ? ' LOAD ERROR ' + r.err : ''))
  if (r.m) {
    md.push('- vw ' + r.m.vw + ' docW ' + r.m.docW + ' docH ' + r.m.docH + ' overflow ' + r.m.overflowCount + ' trunc ' + r.m.truncCount + ' taps<24 ' + r.m.taps.under24Count + ' fonts<12 ' + r.m.smallFontCount)
    for (const o of r.m.overflow.slice(0, 6)) md.push('  - over ' + o.el + ' right=' + o.right + ' w=' + o.w + ' "' + o.text + '"')
    for (const t of r.m.trunc.slice(0, 5)) md.push('  - trunc ' + t.el + ' ' + t.sw + '>' + t.cw + ' "' + t.text + '"')
  }
  md.push('')
}
md.push('## Stats')
for (const w of [390, 320]) {
  const rs = results.filter(r => r.width === w && r.m)
  const avg = (f) => Math.round(rs.reduce((a, r) => a + f(r.m), 0) / Math.max(rs.length, 1) * 10) / 10
  md.push('- ' + w + 'px: routes ' + rs.length + ', avg docH ' + avg(m => m.docH) + ', avg taps<24 ' + avg(m => m.taps.under24Count) + ', avg fonts<12 ' + avg(m => m.smallFontCount) + ', overflow routes ' + rs.filter(r => r.m.overflowCount > 0).length)
}
fs.writeFileSync(path.join(OUT, 'mobile-full.md'), md.join('\n'))
console.log('\nDONE3 results=' + results.length)
