import fs from 'node:fs'
const j = JSON.parse(fs.readFileSync('reports/mobile-audit2.json', 'utf8'))
const slim = (m) => m ? { vw: m.vw, docW: m.docW, over: m.overflowCount, u24: m.taps.under24Count, u44: m.taps.under44Count, lock: m.scrollLocked, vp: m.vpMeta } : null
const out = {
  blogPost: { m: slim(j.blogPost.metrics), typo: j.blogPost.typography, errs: j.blogPost.errors },
  notFound: { m: slim(j.notFound.metrics), body: j.notFound.body },
  headerControls: j.headerControls,
  mobileMenu: { m: slim(j.mobileMenu.metrics), box: j.mobileMenu.container, u24: (j.mobileMenu.metrics?.taps?.under24 || []).slice(0, 5) },
  search: { m: slim(j.searchModal.metrics), box: j.searchModal.box },
  firstVisit: j.firstVisit,
  checkout: { m: slim(j.checkout.metrics), fields: (j.checkout.fields || []).slice(0, 10) },
}
console.log(JSON.stringify(out, null, 1))
