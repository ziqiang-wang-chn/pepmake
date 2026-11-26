const t = await (await fetch('https://pepmake.com/assets/index-C0LVV-tN.css')).text()
const target = t.indexOf('.product-name.compact-title{align-items')
const stack = []
let depth = 0
const open = []
for (let i = 0; i < target; i++) {
  const c = t[i]
  if (c === '{') { const head = t.slice(t.lastIndexOf('}', i) + 1, i).trim().slice(0, 90); open.push(head); depth++ }
  else if (c === '}') { open.pop(); depth-- }
}
console.log(JSON.stringify({ target, enclosing: open.slice(-4), depth }, null, 1))
