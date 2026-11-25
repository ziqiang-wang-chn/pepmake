
import { readFileSync, existsSync, writeFileSync } from 'node:fs'

const BOOT = 'F:\\deomo\\rdap-bootstrap.json'
async function loadBoot() {
  if (!existsSync(BOOT)) {
    const r = await fetch('https://data.iana.org/rdap/dns.json')
    writeFileSync(BOOT, await r.text())
  }
  const j = JSON.parse(readFileSync(BOOT, 'utf8'))
  const map = {}
  for (const [tlds, urls] of j.services) for (const t of tlds) map[t] = urls[0]
  return map
}
const map = await loadBoot()
const domains = process.argv.slice(2)
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

async function check(domain) {
  const tld = domain.split('.').pop()
  const base = map[tld]
  if (!base) return { domain, status: 'no-rdap', tld }
  const url = base.replace(/\/$/, '') + '/domain/' + domain
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/rdap+json' } })
      if (res.status === 404) return { domain, status: 'AVAILABLE', tld, url }
      if (res.status === 200) {
        const j = await res.json()
        const reg = (j.events || []).find(e => e.eventAction === 'registration')
        const exp = (j.events || []).find(e => e.eventAction === 'expiration')
        const registrar = (j.entities || []).find(e => (e.roles || []).includes('registrar'))
        const rname = registrar?.vcardArray?.[1]?.find(x => x[0] === 'fn')?.[3] || ''
        return { domain, status: 'REGISTERED', tld, created: reg?.eventDate || '', expires: exp?.eventDate || '', registrar: rname }
      }
      if (res.status === 429 || res.status >= 500) { await sleep(1500 * (attempt + 1)); continue }
      return { domain, status: 'HTTP ' + res.status, tld, url }
    } catch (e) { await sleep(800); if (attempt === 2) return { domain, status: 'error', detail: e.message } }
  }
  return { domain, status: 'rate-limited' }
}

const out = []
for (let i = 0; i < domains.length; i += 3) {
  const chunk = domains.slice(i, i + 3)
  out.push(...await Promise.all(chunk.map(check)))
  await sleep(300)
}
console.log(JSON.stringify(out))
