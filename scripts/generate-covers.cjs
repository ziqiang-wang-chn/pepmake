/**
 * Generate programmatic article cover images (800x450 webp) for every research
 * article, in one unified style. Playwright renders an HTML template (reliable
 * font rendering), sharp compresses to webp.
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

// (slug, display name, formula/theme line, category tag)
const COVERS = [
    { slug: 'aod-9604-research-peptide', name: 'AOD-9604', formula: 'hGH Fragment 177-191 · 1817 Da', cat: 'Metabolic Research' },
    { slug: 'bpc-157-vs-tb-500', name: 'BPC-157 vs TB-500', formula: 'Comparative Research Profile', cat: 'Tissue Repair Research' },
    { slug: 'cjc-1295-research-peptide', name: 'CJC-1295', formula: 'GHRH Analog · GRF 1-29', cat: 'Growth Hormone Research' },
    { slug: 'custom-peptide-synthesis-guide', name: 'Custom Peptide Synthesis', formula: 'Fmoc SPPS · Purity Grades', cat: 'Synthesis Guide' },
    { slug: 'dsip-research-peptide', name: 'DSIP', formula: 'Trp-Ala-Gly-Gly-Asp-Ala-Ser-Gly-Glu', cat: 'Sleep Research' },
    { slug: 'epitalon-research-peptide', name: 'Epitalon', formula: 'Ala-Glu-Asp-Gly · Tetrapeptide', cat: 'Longevity Research' },
    { slug: 'ghk-cu-copper-peptide-skin-research', name: 'GHK-Cu', formula: 'Gly-His-Lys · Cu(II) Complex', cat: 'Dermal Research' },
    { slug: 'glp-1-research-peptides-buyers-guide', name: 'GLP-1 Research Peptides', formula: 'Mono · Dual · Triple Agonists', cat: 'Metabolic Research' },
    { slug: 'glutathione-research-peptide', name: 'Glutathione', formula: 'gamma-Glu-Cys-Gly · 307.3 Da', cat: 'Antioxidant Research' },
    { slug: 'how-to-choose-research-peptide-supplier', name: 'Choosing a Peptide Supplier', formula: 'COA · HPLC · Traceability', cat: "Buyer's Guide" },
    { slug: 'how-to-store-peptides', name: 'Peptide Storage', formula: 'Temperature · Moisture · Freeze-Thaw', cat: 'Lab Guide' },
    { slug: 'hplc-vs-mass-spectrometry-peptide-purity', name: 'HPLC vs Mass Spectrometry', formula: 'Purity vs Identity', cat: 'Analytical Guide' },
    { slug: 'ipamorelin-research-peptide', name: 'Ipamorelin', formula: 'Aib-His-D-2-Nal-D-Phe-Lys-NH2', cat: 'Growth Hormone Research' },
    { slug: 'kisspeptin-10-research-peptide', name: 'Kisspeptin-10', formula: 'Decapeptide · KISS1R', cat: 'Reproductive Axis Research' },
    { slug: 'lab-beginner-peptide-mistakes', name: "Lab Beginner's Guide", formula: 'Common Peptide Mistakes', cat: 'Lab Guide' },
    { slug: 'melanotan-ii-research-peptide', name: 'Melanotan II', formula: 'Ac-Nle-cyclo[Asp-His-D-Phe-Arg-Trp-Lys]-NH2', cat: 'Melanocortin Research' },
    { slug: 'mots-c-research-peptide', name: 'MOTS-c', formula: 'Mitochondrial-Derived Peptide', cat: 'Mitochondrial Research' },
    { slug: 'nad-plus-longevity-research', name: 'NAD+', formula: 'Redox Cofactor · Sirtuin Signaling', cat: 'Longevity Research' },
    { slug: 'oxytocin-research-peptide', name: 'Oxytocin', formula: 'CYIQNCPLG-NH2', cat: 'Neuropeptide Research' },
    { slug: 'peptide-coa-guide', name: 'Peptide COA Guide', formula: 'HPLC Purity · MS Identity', cat: 'Analytical Guide' },
    { slug: 'peptide-reconstitution-handling-protocol', name: 'Reconstitution Protocol', formula: 'Laboratory Handling Guide', cat: 'Lab Protocol' },
    { slug: 'peptide-skincare-ingredients-guide', name: 'Peptides in Skincare', formula: 'Ingredient Labels', cat: 'Dermal Research' },
    { slug: 'peptide-supplier-red-flags', name: 'Supplier Red Flags', formula: 'What to Avoid', cat: "Buyer's Guide" },
    { slug: 'pt-141-research-peptide', name: 'PT-141', formula: 'MC3R/MC4R Cyclic Agonist', cat: 'Melanocortin Research' },
    { slug: 'retatrutide-research-peptide', name: 'Retatrutide', formula: 'Triple GIP/GLP-1/Glucagon Agonist', cat: 'Metabolic Research' },
    { slug: 'selank-research-peptide', name: 'Selank', formula: 'Thr-Lys-Pro-Arg-Pro-Gly-Pro', cat: 'Neuropeptide Research' },
    { slug: 'semaglutide-research-peptide', name: 'Semaglutide', formula: 'Long-Acting GLP-1 Agonist', cat: 'Metabolic Research' },
    { slug: 'semax-research-peptide', name: 'Semax', formula: 'Met-Glu-His-Phe-Pro-Gly-Pro', cat: 'Nootropic Research' },
    { slug: 'sermorelin-research-peptide', name: 'Sermorelin', formula: 'GHRH(1-29)-NH2', cat: 'Growth Hormone Research' },
    { slug: 'tb-500-research-peptide', name: 'TB-500', formula: 'Thymosin Beta-4 Fragment', cat: 'Tissue Repair Research' },
    { slug: 'thymosin-alpha-1-research-peptide', name: 'Thymosin Alpha-1', formula: '28 aa · N-acetylated', cat: 'Immunology Research' },
    { slug: 'tirzepatide-research-peptide', name: 'Tirzepatide', formula: 'Dual GIP/GLP-1 Agonist', cat: 'Metabolic Research' },
    { slug: 'what-are-peptides', name: 'What Are Peptides?', formula: 'Peptide Chemistry Primer', cat: 'Peptide Science' },
    { slug: 'what-is-bpc-157', name: 'What Is BPC-157?', formula: 'GEPPPGKPADDAGLV · 1419 Da', cat: 'Tissue Repair Research' },
    { slug: 'white-label-peptide-guide', name: 'White-Label Peptides', formula: 'Private-Label Manufacturing Guide', cat: "Buyer's Guide" },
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
  <div class="sub">Research Peptide</div>
  <div class="formula">${esc(c.formula)}</div>
  <div class="cat">${esc(c.cat)}</div>
  <div class="brand">PEPMAKE</div>
</body></html>`;
}

(async () => {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 });
    let done = 0;
    for (const c of COVERS) {
        await page.setContent(coverHtml(c), { waitUntil: 'load' });
        await page.waitForTimeout(120);
        const png = await page.screenshot({ type: 'png' });
        const webp = await sharp(png).webp({ quality: 76 }).toBuffer();
        for (const dir of OUT_DIRS) {
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, `${c.slug}.webp`), webp);
        }
        done++;
    }
    await browser.close();
    console.log(`Generated ${done} covers.`);
})().catch(err => { console.error('COVER ERROR:', err.message); process.exit(1); });
