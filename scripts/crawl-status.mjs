import fs from 'node:fs'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const xml = await (await fetch('https://pepmake.com/sitemap.xml')).text()
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])

function classify(html, status) {
  if (/Error 1101|Worker threw exception/.test(html)) return 'error-1101-worker'
  if (/Article not found/i.test(html)) return 'article-not-found'
  if (/^Not Found\s*$/i.test(html.trim())) return 'bare-not-found'
  if (status === 404) return 'http-404'
  if (status >= 500) return 'http-' + status
  if (status >= 400) return 'http-' + status
  if (!/PEPMAKE/i.test(html)) return 'no-brand'
  return 'ok'
}

const results = []
const queue = urls.slice()
const worker = async () => {
  while (queue.length) {
    const url = queue.shift()
    let rec = { url }
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' }, redirect: 'follow' })
      const html = await r.text()
      rec.status = r.status
      rec.finalUrl = r.url
      rec.len = html.length
      rec.kind = classify(html, r.status)
      rec.title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] ? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)[1].trim().slice(0, 100) : null
      const vp = html.match(/<meta[^>]+name=["']viewport["'][^>]*>/i)
      rec.viewport = vp ? /content=["']([^"']*)/i.exec(vp[0])?.[1] || null : null
      rec.hasRoot = /id=["']root["']/.test(html)
    } catch (e) { rec.error = String(e.message).slice(0, 120) }
    results.push(rec)
  }
}
await Promise.all(Array.from({ length: 8 }, worker))
results.sort((a, b) => a.url.localeCompare(b.url))
const summary = {}
for (const r of results) summary[r.kind || 'error'] = (summary[r.kind || 'error'] || 0) + 1
fs.writeFileSync('reports/crawl-status.json', JSON.stringify({ summary, results }, null, 1))
console.log(JSON.stringify({
  summary,
  bad: results.filter(r => r.kind !== 'ok').map(r => r.url.replace('https://pepmake.com', '') + ' :: ' + r.kind + ' :: ' + (r.title || '')),
  noViewport: results.filter(r => r.kind === 'ok' && !r.viewport).map(r => r.url.replace('https://pepmake.com', '')),
  noRoot: results.filter(r => r.kind === 'ok' && !r.hasRoot).map(r => r.url.replace('https://pepmake.com', '')),
}, null, 1))
