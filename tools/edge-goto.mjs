
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { writeFileSync, mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9333
const PROFILE = 'F:\\deomo\\.edge-prof'
const OUT = 'F:\\deomo\\shots'
const urls = process.argv.slice(2)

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
        ;(this.listeners.get(msg.method) || []).forEach(f => { try { f(msg.params, msg.sessionId) } catch {} })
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
  on(method, fn) { const a = this.listeners.get(method) || []; a.push(fn); this.listeners.set(method, a) }
}

async function version() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch('http://127.0.0.1:' + PORT + '/json/version'); if (r.ok) return await r.json() } catch {}
    await sleep(300)
  }
  return null
}

let ver = await version()
if (!ver) {
  const c = spawn(EDGE, ['--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--no-first-run',
    '--no-default-browser-check', '--new-window', 'about:blank'], { detached: true, stdio: 'ignore' })
  c.unref(); ver = await version()
}
if (!ver) { console.log('ERROR: no debug endpoint'); process.exit(1) }

const cdp = new CDP(ver.webSocketDebuggerUrl)
await cdp.connect()
mkdirSync(OUT, { recursive: true })

const KEY = /available|taken|reserved|premium|buy now|for sale|\$\s?\d|is available|not been registered|注册|已注册|未注册/i

for (const url of urls) {
  const t0 = Date.now()
  let targetId
  try {
    ;({ targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }))
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
    await cdp.send('Page.enable', {}, sessionId)
    const done = new Promise(res => cdp.on('Page.loadEventFired', (p, sid) => { if (sid === sessionId) res(true) }))
    await cdp.send('Page.navigate', { url }, sessionId)
    await Promise.race([done, sleep(22000)])
    await sleep(2500)
    const r = await cdp.send('Runtime.evaluate', {
      expression: 'JSON.stringify({title: document.title, url: location.href, text: document.body.innerText})',
      returnByValue: true
    }, sessionId)
    const data = JSON.parse(r.result.value)
    const lines = data.text.split('\n').map(s => s.trim()).filter(Boolean)
    const hits = lines.filter(l => KEY.test(l)).slice(0, 25)
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId)
    const name = 'shots/' + url.replace(/[^a-z0-9]+/gi, '_').slice(-50) + '.png'
    writeFileSync(OUT + '\\' + name.split('/').pop(), Buffer.from(shot.data, 'base64'))
    console.log('== ' + url)
    console.log('   title: ' + data.title + '  (' + (Date.now() - t0) + 'ms)  shot=' + name)
    for (const h of hits) console.log('   | ' + h.slice(0, 160))
  } catch (e) {
    console.log('== ' + url + '  ERROR ' + e.message)
  } finally {
    if (targetId) { try { await cdp.send('Target.closeTarget', { targetId }) } catch {} }
  }
}
console.log('DONE')
process.exit(0)
