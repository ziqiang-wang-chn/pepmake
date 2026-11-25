
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9333
const PROFILE = 'F:\\deomo\\.edge-prof'
const domains = process.argv.slice(2)
const TARGET_URL = (d) => 'https://www.whois.com/whois/' + d

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); this.listeners = new Map() }
  async connect() {
    this.ws = new WebSocket(this.wsUrl)
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error('ws error')) })
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id)
        clearTimeout(timer); this.pending.delete(msg.id)
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
      } else if (msg.method) {
        const fns = this.listeners.get(msg.method) || []
        fns.forEach(f => { try { f(msg.params, msg.sessionId) } catch {} })
      }
    }
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id
    const payload = { id, method, params }
    if (sessionId) payload.sessionId = sessionId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('timeout ' + method)) }, 45000)
      this.pending.set(id, { resolve, reject, timer })
      this.ws.send(JSON.stringify(payload))
    })
  }
  on(method, fn) {
    const arr = this.listeners.get(method) || []
    arr.push(fn); this.listeners.set(method, arr)
  }
}

async function getVersion() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/version')
      if (r.ok) return await r.json()
    } catch {}
    await sleep(300)
  }
  throw new Error('browser debug endpoint not reachable')
}

const child = spawn(EDGE, [
  '--remote-debugging-port=' + PORT,
  '--user-data-dir=' + PROFILE,
  '--no-first-run', '--no-default-browser-check', '--disable-features=msEdgeSidebarV2',
  '--new-window', 'about:blank'
], { detached: true, stdio: 'ignore' })
child.unref()

const ver = await getVersion()
const cdp = new CDP(ver.webSocketDebuggerUrl)
await cdp.connect()

const results = []
for (const d of domains) {
  const t0 = Date.now()
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: TARGET_URL(d) })
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    const loaded = new Promise((res) => {
      const handler = (p, sid) => { if (sid === sessionId && p.name === 'Page.loadEventFired') res(true) }
      cdp.on('Page.loadEventFired', handler)
      setTimeout(() => res(false), 30000)
    })
    await loaded
    await sleep(1200)
    const r = await cdp.send('Runtime.evaluate', {
      expression: 'JSON.stringify({title: document.title, url: location.href, text: document.body.innerText.slice(0, 2500)})',
      returnByValue: true
    }, sessionId)
    const data = JSON.parse(r.result.value)
    results.push({ domain: d, ok: true, ms: Date.now() - t0, title: data.title, url: data.url, text: data.text })
    await cdp.send('Target.closeTarget', { targetId })
  } catch (e) {
    results.push({ domain: d, ok: false, error: e.message })
  }
}
console.log(JSON.stringify(results))
process.exit(0)
