import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.AUDIT_BASE || 'https://pepmake.com'
const OUT = path.resolve('reports')
const SHOTS = path.resolve('shots', 'mobile')
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com', 'connect.facebook.net', 'clarity.ms', 'hotjar']
const SMOKE = process.argv.includes('--smoke')

const VIEWPORTS = [
  { name: 'iphone13', width: 390, height: 844, dpr: 3, shots: true },
  { name: 'narrow320', width: 320, height: 640, dpr: 2, shots: false },
]

function collectMetrics() {
  const vw = window.innerWidth
  const de = document.documentElement
  const visible = (el) => {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }
  const label = (el) => {
    let s = el.tagName.toLowerCase()
    if (el.id) s += '#' + el.id
    const cls = Array.from(el.classList || []).filter(c => c && !/^(css|sc|jsx)-/.test(c)).slice(0, 2)
    if (cls.length) s += '.' + cls.join('.')
    return s
  }
  const snippet = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 70)
  const clipped = (el) => {
    let p = el.parentElement
    while (p && p !== de) {
      const cs = getComputedStyle(p)
      if (/(hidden|auto|scroll|clip)/.test(cs.overflowX) || /(hidden|auto|scroll|clip)/.test(cs.overflowY)) return true
      p = p.parentElement
    }
    return false
  }
  const overflow = []
  const all = document.body ? document.body.getElementsByTagName('*') : []
  for (let i = 0; i < all.length; i++) {
    const el = all[i]
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    const right = r.left + r.width
    if (right > vw + 1 && !clipped(el)) {
      overflow.push({ el: label(el), left: Math.round(r.left), right: Math.round(right), w: Math.round(r.width), h: Math.round(r.height), text: snippet(el) })
    }
  }
  const taps = { total: 0, under24: [], under44: [] }
  for (const el of document.querySelectorAll('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, [onclick]')) {
    if (!visible(el)) continue
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue
    const r = el.getBoundingClientRect()
    const w = Math.round(r.width), h = Math.round(r.height)
    taps.total++
    const item = { el: label(el), w, h, text: snippet(el) }
    if (w < 24 || h < 24) taps.under24.push(item)
    else if (w < 44 || h < 44) taps.under44.push(item)
  }
  const small = []
  const seen = new Set()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let n
  while ((n = walker.nextNode())) {
    const el = n.parentElement
    if (!el || seen.has(el)) continue
    const t = (n.textContent || '').trim()
    if (t.length < 2) continue
    if (!visible(el)) continue
    seen.add(el)
    const fs = parseFloat(getComputedStyle(el).fontSize)
    if (fs < 12) small.push({ el: label(el), px: Math.round(fs * 10) / 10, text: t.slice(0, 60) })
  }
  const fixedWide = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed') continue
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width > vw + 1) fixedWide.push({ el: label(el), w: Math.round(r.width) })
  }
  return {
    vw,
    docW: de.scrollWidth,
    bodyW: document.body ? document.body.scrollWidth : 0,
    docH: de.scrollHeight,
    overflow: overflow.slice(0, 25),
    overflowCount: overflow.length,
    taps: { total: taps.total, under24: taps.under24.slice(0, 12), under24Count: taps.under24.length, under44: taps.under44.slice(0, 12), under44Count: taps.under44.length },
    smallFonts: small.slice(0, 12),
    smallFontCount: small.length,
    fixedWide: fixedWide.slice(0, 10),
  }
}

async function autoScroll(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.8)
    let y = 0
    let max = document.documentElement.scrollHeight
    for (let i = 0; i < 40 && y < max; i++) {
      window.scrollTo(0, y)
      await new Promise(r => setTimeout(r, 110))
      y += step
      max = document.documentElement.scrollHeight
    }
    window.scrollTo(0, 0)
    await new Promise(r => setTimeout(r, 250))
  })
}

function slugify(s) {
  return s.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'
}

async function newPage(ctx) {
  const page = await ctx.newPage()
  await page.addInitScript(() => {
    try {
      localStorage.setItem('pepmake_age_verified', '1')
      localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1 }))
    } catch (e) {}
  })
  await page.route('**/*', route => {
    const url = route.request().url()
    if (BLOCK.some(b => url.includes(b))) return route.abort().catch(() => {})
    return route.continue().catch(() => {})
  })
  page.errors = []
  page.on('pageerror', e => page.errors.push('pageerror: ' + String(e.message).slice(0, 160)))
  page.on('console', m => { if (m.type() === 'error') page.errors.push('console: ' + m.text().slice(0, 160)) })
  return page
}

async function load(page, url) {
  await page.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  try { await page.waitForLoadState('networkidle', { timeout: 9000 }) } catch (e) {}
  await autoScroll(page)
  await page.waitForTimeout(300)
}

const browser = await chromium.launch({ headless: true, channel: 'msedge' })
const results = []
let routes = []

const discoverCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
const dp = await newPage(discoverCtx)
try {
  await load(dp, '/products')
  routes = await dp.evaluate(() => {
    const hrefs = Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(Boolean)
    const product = hrefs.find(h => /^\/products\/[^/?#]+$/.test(h))
    const category = hrefs.find(h => /^\/category\/[^/?#]+$/.test(h))
    return { product, category, hrefs: hrefs.slice(0, 40) }
  })
  await load(dp, '/blog')
  routes.blog = await dp.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).find(h => /^\/blog\/[^/?#]+$/.test(h)) || null)
} catch (e) {
  console.error('discovery failed:', e.message)
}
await discoverCtx.close()

const baseRoutes = [
  ['home', '/'],
  ['products', '/products'],
  ['product-detail', routes.product],
  ['category', routes.category],
  ['custom', '/custom'],
  ['quality', '/quality'],
  ['contact', '/contact'],
  ['faq', '/faq'],
  ['blog', '/blog'],
  ['blog-post', routes.blog],
  ['about', '/about'],
  ['checkout', '/checkout'],
  ['partner', '/partner'],
  ['signup', '/signup'],
  ['terms', '/terms'],
  ['privacy', '/privacy'],
  ['shipping', '/shipping'],
  ['after-sales', '/after-sales'],
  ['feedback', '/feedback'],
  ['admin-bossx', '/bossx'],
  ['admin-blog', '/blogadm'],
].filter(r => r[1])

const audit = SMOKE ? baseRoutes.slice(0, 2) : baseRoutes

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, userAgent: UA, isMobile: true, hasTouch: true, deviceScaleFactor: vp.dpr, locale: 'en-US' })
  for (const [name, route] of audit) {
    const page = await newPage(ctx)
    let m = null
    let err = null
    try {
      await load(page, route)
      m = await page.evaluate(collectMetrics)
      if (vp.shots) {
        await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false })
      }
    } catch (e) {
      err = String(e.message).split('\n')[0].slice(0, 200)
    }
    results.push({ viewport: vp.name, vw: vp.width, route: name, path: route, metrics: m, errors: page.errors.slice(0, 5), loadError: err })
    process.stdout.write('. ')
    await page.close()
  }
  await ctx.close()
}
await browser.close()

const report = { base: BASE, ua: UA, generatedAt: new Date().toISOString(), results }
fs.writeFileSync(path.join(OUT, 'mobile-audit.json'), JSON.stringify(report, null, 1))

function md() {
  const lines = []
  lines.push('# Mobile adaptation audit — ' + BASE)
  lines.push('')
  lines.push('Generated: ' + report.generatedAt + '  |  UA: iPhone 13 Safari  |  Viewports: 390x844 (dpr3), 320x640 (dpr2)')
  lines.push('')
  for (const vp of VIEWPORTS) {
    const rows = results.filter(r => r.viewport === vp.name)
    lines.push('## ' + vp.name + ' (' + vp.width + 'px)')
    lines.push('')
    lines.push('| route | docW | overflow | <24px taps | <44px taps | fonts <12px | fixed >vw | load error |')
    lines.push('|---|---|---|---|---|---|---|---|')
    for (const r of rows) {
      const m = r.metrics
      lines.push('| ' + r.path + ' | ' + (m ? m.docW : '-') + ' | ' + (m ? m.overflowCount : '-') + ' | ' + (m ? m.taps.under24Count : '-') + ' | ' + (m ? m.taps.under44Count : '-') + ' | ' + (m ? m.smallFontCount : '-') + ' | ' + (m && m.fixedWide.length ? m.fixedWide.length : 0) + ' | ' + (r.loadError || (r.errors.length ? r.errors.length + ' console err' : '')) + ' |')
    }
    lines.push('')
  }
  lines.push('## Details')
  for (const r of results) {
    const m = r.metrics
    if (!m) { lines.push('### ' + r.viewport + ' ' + r.path + ' — LOAD ERROR: ' + r.loadError); continue }
    const bad = m.overflowCount > 0 || m.taps.under24Count > 0 || m.smallFontCount > 0 || m.docW > m.vw
    if (!bad) continue
    lines.push('### ' + r.viewport + ' ' + r.path + ' — docW ' + m.docW + ' / vw ' + m.vw + ' / h ' + m.docH)
    if (m.docW > m.vw) lines.push('- **Horizontal overflow: document is ' + (m.docW - m.vw) + 'px wider than viewport**')
    for (const o of m.overflow.slice(0, 10)) lines.push('- overflow el ' + o.el + ' [' + o.left + '→' + o.right + '] w=' + o.w + ' h=' + o.h + ' "' + o.text + '"')
    for (const t of m.taps.under24.slice(0, 8)) lines.push('- tap <24px ' + t.el + ' ' + t.w + 'x' + t.h + ' "' + t.text + '"')
    for (const t of m.taps.under44.slice(0, 5)) lines.push('- tap <44px ' + t.el + ' ' + t.w + 'x' + t.h + ' "' + t.text + '"')
    for (const f of m.smallFonts.slice(0, 5)) lines.push('- font ' + f.px + 'px ' + f.el + ' "' + f.text + '"')
    for (const f of r.errors) lines.push('- console: ' + f)
    lines.push('')
  }
  return lines.join('\n')
}
fs.writeFileSync(path.join(OUT, 'mobile-audit.md'), md())
console.log('DONE routes=' + results.length + ' report=reports/mobile-audit.md')
