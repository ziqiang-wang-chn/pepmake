/**
 * Generate programmatic article cover images (800x450 webp) using Playwright
 * to render an HTML template, then sharp to compress. Text renders reliably
 * in the real browser (sharp's librsvg cannot load fonts on Windows).
 *
 * Usage: node scripts/generate-covers.cjs
 */
const { chromium } = require('playwright');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const OUT_DIRS = [
    path.resolve('public/r2/research'),
    path.resolve('public/research'),
];

// (slug, product name, molecular/sequence line, category)
const COVERS = [
    { slug: 'glutathione-research-peptide', name: 'Glutathione', sub: 'Research Peptide', formula: 'gamma-Glu-Cys-Gly · 307.3 Da', cat: 'Antioxidant Research' },
    { slug: 'oxytocin-research-peptide', name: 'Oxytocin', sub: 'Research Peptide', formula: 'CYIQNCPLG-NH2', cat: 'Neuropeptide Research' },
    { slug: 'melanotan-ii-research-peptide', name: 'Melanotan II', sub: 'Research Peptide', formula: 'Ac-Nle-cyclo[Asp-His-D-Phe-Arg-Trp-Lys]-NH2', cat: 'Melanocortin Research' },
    { slug: 'pt-141-research-peptide', name: 'PT-141 (Bremelanotide)', sub: 'Research Peptide', formula: 'Cyclic Heptapeptide · MC3R/MC4R', cat: 'Melanocortin Research' },
    { slug: 'thymosin-alpha-1-research-peptide', name: 'Thymosin Alpha-1', sub: 'Research Peptide', formula: '28 aa · N-acetylated', cat: 'Immunology Research' },
    { slug: 'kisspeptin-10-research-peptide', name: 'Kisspeptin-10', sub: 'Research Peptide', formula: 'Decapeptide · KISS1R', cat: 'Reproductive Axis Research' },
    { slug: 'dsip-research-peptide', name: 'DSIP', sub: 'Research Peptide', formula: 'Trp-Ala-Gly-Gly-Asp-Ala-Ser-Gly-Glu', cat: 'Sleep Research' },
];

function coverHtml(c) {
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:800px; height:450px; overflow:hidden; font-family:'Segoe UI', Arial, sans-serif;
         background: radial-gradient(1200px 600px at 15% -10%, #1e293b 0%, #0f172a 45%, #062923 100%); }
  .grid { position:absolute; inset:0; opacity:.35;
          background-image: linear-gradient(rgba(94,234,212,.10) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(94,234,212,.10) 1px, transparent 1px);
          background-size: 34px 34px; }
  .glow { position:absolute; width:480px; height:480px; right:-120px; top:-140px; border-radius:50%;
          background: radial-gradient(circle, rgba(13,148,136,.28) 0%, transparent 62%); }
  .badge { position:absolute; top:34px; left:40px; font-size:13px; font-weight:700; letter-spacing:.18em;
           color:#5eead4; border:1px solid rgba(94,234,212,.4); border-radius:20px; padding:6px 14px; }
  .name { position:absolute; left:40px; right:40px; top:170px; font-size:44px; font-weight:800; color:#fff;
          line-height:1.15; text-shadow:0 2px 18px rgba(0,0,0,.35); }
  .sub { position:absolute; left:40px; top:260px; font-size:19px; font-weight:600; color:#99f6e4; }
  .formula { position:absolute; left:40px; top:300px; font-size:16px; color:#94a3b8; }
  .cat { position:absolute; left:40px; bottom:30px; font-size:12px; font-weight:600; letter-spacing:.1em;
         color:#64748b; text-transform:uppercase; }
  .brand { position:absolute; right:40px; bottom:30px; font-size:12px; font-weight:800; letter-spacing:.12em; color:#334155; }
</style></head>
<body>
  <div class="grid"></div><div class="glow"></div>
  <div class="badge">PEPMAKE RESEARCH</div>
  <div class="name">${esc(c.name)}</div>
  <div class="sub">${esc(c.sub)}</div>
  <div class="formula">${esc(c.formula)}</div>
  <div class="cat">${esc(c.cat)}</div>
  <div class="brand">PEPMAKE</div>
</body></html>`;
}

(async () => {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 });
    for (const c of COVERS) {
        await page.setContent(coverHtml(c), { waitUntil: 'load' });
        await page.waitForTimeout(150);
        const png = await page.screenshot({ type: 'png' });
        const webp = await sharp(png).webp({ quality: 76 }).toBuffer();
        for (const dir of OUT_DIRS) {
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, `${c.slug}.webp`), webp);
        }
        console.log(`generated ${c.slug}.webp (${(webp.length / 1024).toFixed(1)} KB)`);
    }
    await browser.close();
    console.log('Done.');
})().catch(err => { console.error('COVER ERROR:', err.message); process.exit(1); });
