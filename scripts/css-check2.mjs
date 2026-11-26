const t = await (await fetch('https://pepmake.com/assets/index-C0LVV-tN.css')).text()
const idx = []
let i = -1
while ((i = t.indexOf('compact-title', i + 1)) !== -1) idx.push(i)
const ctx = idx.map(p => t.slice(Math.max(0, p - 90), p + 160))
const media = []
let j = -1
while ((j = t.indexOf('@media (max-width:768px)', j + 1)) !== -1) media.push(j)
console.log(JSON.stringify({ count: idx.length, ctx: ctx.slice(0, 4), mediaAt: media.slice(0, 5), has44: t.includes('min-height:44px!important') }, null, 1))
