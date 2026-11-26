const res = await fetch('https://pepmake.com/?cb=' + Date.now())
const html = await res.text()
const links = [...html.matchAll(/href="([^"]+\.css)"/g)].map(m => m[1])
const out = { links }
for (const l of links) {
  const u = l.startsWith('http') ? l : 'https://pepmake.com' + l
  const t = await (await fetch(u)).text()
  out[l] = { bytes: t.length, parity: t.includes('Mobile parity pass'), compact: t.includes('.product-name.compact-title'), footerSocial: t.includes('.footer-social-link'), tail: t.slice(-260) }
}
console.log(JSON.stringify(out, null, 1))
