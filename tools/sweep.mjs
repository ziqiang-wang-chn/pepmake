
const { readFileSync } = await import('node:fs')
const j = JSON.parse(readFileSync('F:\\deomo\\rdap-bootstrap.json', 'utf8'))
const map = {}
for (const [tl, urls] of j.services) for (const t of tl) map[t] = urls[0]
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const list = process.argv.slice(2)

async function check(d) {
  const tld = d.split('.').pop(); const base = map[tld]
  if (!base) return { d, s: 'no-rdap' }
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(base.replace(/\/$/, '') + '/domain/' + d, { headers: { Accept: 'application/rdap+json' } })
      if (r.status === 404) return { d, s: 'FREE' }
      if (r.status === 200) return { d, s: 'taken' }
      if (r.status === 429 || r.status >= 500) { await sleep(1200 * (i + 1)); continue }
      return { d, s: 'http' + r.status }
    } catch (e) { await sleep(600); if (i === 2) return { d, s: 'err' } }
  }
  return { d, s: 'rl' }
}
const out = []
for (let i = 0; i < list.length; i += 6) {
  out.push(...await Promise.all(list.slice(i, i + 6).map(check)))
  await sleep(200)
}
console.log(out.filter(o => o.s === 'FREE').map(o => o.d).join(' '))
console.log('--- non-free count:', out.filter(o => o.s !== 'FREE').length, 'of', out.length)
