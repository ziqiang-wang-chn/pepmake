import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'public', 'r2', 'coa', 'webp');
const products = JSON.parse(fs.readFileSync(path.join(root, 'sql', 'pepmake_products.json'), 'utf8'));
const productById = new Map(products.map(p => [p.id, p]));

// Supplier code -> catalog product. `verified: false` entries must be checked by QA
// before they are linked as a confirmed product in production.
const EXPLICIT = {
  '50AM': { productId: 'AM', strength: '50mg/vial' },
  '5AM': { productId: 'AM', strength: '5mg/vial' },
  'BB20': { productId: 'BB', strength: '20mg/vial' },
  'BB20-2': { productId: 'BB', strength: '20mg/vial', batch: '2' },
  'BB20-98pct': { productId: 'BB', strength: '20mg/vial', purityNote: '98% release variant' },
  'BC10': { productId: 'BPC', strength: '10mg/vial' },
  'BT10': { productId: 'TB', strength: '10mg/vial' },
  'CGL10': { productId: 'CGL', strength: '10mg/vial' },
  'CGL5': { productId: 'CGL', strength: '5mg/vial' },
  'CP10-98pct': { productId: 'CP', strength: '10mg/vial', purityNote: '98% release variant' },
  'CP20': { productId: 'CP', strength: '20mg/vial' },
  'CU100': { productId: 'CU', strength: '100mg/vial' },
  'CU50': { productId: 'CU', strength: '50mg/vial' },
  'DS10': { productId: 'DS', strength: '10mg/vial' },
  'IP5': { productId: 'IP', strength: '5mg/vial' },
  'KLOW80': { productId: 'KLOW', strength: '80mg/vial' },
  'KPV10': { productId: 'KP', strength: '10mg/vial' },
  'KPV10-2': { productId: 'KP', strength: '10mg/vial', batch: '2' },
  'KPV5': { productId: 'KP', strength: '5mg/vial' },
  'MAX20': { productId: null, productName: 'Prostamax', category: 'longevity-research', strength: '20mg/vial', verified: true },
  'MS40': { productId: 'MS', strength: '40mg/vial' },
  'NJ500': { productId: 'NJ', strength: '500mg/vial' },
  'P41': { productId: 'PT', strength: '10mg/vial', verified: true },
  'P41-2': { productId: 'PT', strength: '10mg/vial', batch: '2', verified: true },
  'PA20': { productId: null, productName: 'Pancragen', category: 'longevity-research', strength: '20mg/vial', verified: true },
  'RT5': { productId: 'RT', strength: '5mg/vial' },
  'RT10': { productId: 'RT', strength: '10mg/vial' },
  'RT15': { productId: 'RT', strength: '15mg/vial' },
  'RT15-2': { productId: 'RT', strength: '15mg/vial', batch: '2' },
  'RT20': { productId: 'RT', strength: '20mg/vial' },
  'RT20-2': { productId: 'RT', strength: '20mg/vial', batch: '2' },
  'RT30': { productId: 'RT', strength: '30mg/vial' },
  'RT40': { productId: 'RT', strength: '40mg/vial' },
  'RT50': { productId: 'RT', strength: '50mg/vial' },
  'RT60': { productId: 'RT', strength: '60mg/vial' },
  'SK10': { productId: 'SK', strength: '10mg/vial' },
  'SMO10': { productId: 'SMO', strength: '10mg/vial' },
  'SMO10-2': { productId: 'SMO', strength: '10mg/vial', batch: '2' },
  'TR5': { productId: 'TR', strength: '5mg/vial' },
  'TR10': { productId: 'TR', strength: '10mg/vial' },
  'TR15': { productId: 'TR', strength: '15mg/vial' },
  'TR20': { productId: 'TR', strength: '20mg/vial' },
  'TR30': { productId: 'TR', strength: '30mg/vial' },
  'TR40': { productId: 'TR', strength: '40mg/vial' },
  'TR50': { productId: 'TR', strength: '50mg/vial' },
  'TR60': { productId: 'TR', strength: '60mg/vial' },
  'TSM10': { productId: 'TSM', strength: '10mg/vial' },
  'TSM20': { productId: 'TSM', strength: '20mg/vial' },
  'XA5': { productId: 'XA', strength: '5mg/vial' },
};

// Values read directly from the COA images during local review.
const METADATA = {
  '50AM': { purity: '99.66%', netContent: '56.80mg', reported: '2026-10-31' },
  'MAX20': { purity: '99.25%', netContent: '21.65mg', reported: '2026-08-10' },
  'MS40': { purity: '99.75%', netContent: '43.28mg', reported: '2026-11-02' },
  'NJ500': { purity: '99.84%', netContent: '528.60mg', reported: '2026-08-10' },
  'P41': { purity: '99.28%', netContent: '10.92mg', reported: '2026-11-02' },
  'P41-2': { purity: '99.03%', netContent: '11.05mg', reported: '2026-11-09' },
  'PA20': { purity: '99.76%', netContent: '22.14mg', reported: '2026-08-02' },
};

const files = fs.readdirSync(sourceDir).filter(name => /\.webp$/i.test(name));
const missing = files.filter(name => !EXPLICIT[path.basename(name, '.webp')]);
if (missing.length) {
  throw new Error(`Unmapped COA files: ${missing.join(', ')}`);
}

const coas = files.map(file => {
  const code = path.basename(file, '.webp');
  const entry = EXPLICIT[code];
  const product = entry.productId ? productById.get(entry.productId) : null;
  if (entry.productId && !product) throw new Error(`Unknown productId ${entry.productId} for ${code}`);

  const productName = entry.productName || product.name;
  const abbreviation = entry.abbreviation || product?.abbreviation || product?.id || null;
  const category = entry.category || product.category;
  const batchLabel = entry.batch ? ` (batch ${entry.batch})` : '';
  const title = `${productName} — ${entry.strength}${batchLabel}`;

  return {
    id: `coa-${code.toLowerCase()}`,
    source: 'image',
    productId: product?.id || null,
    productName,
    abbreviation,
    category,
    coaCode: code,
    strength: entry.strength,
    batch: entry.batch || null,
    purityNote: entry.purityNote || null,
    purity: METADATA[code]?.purity || null,
    netContent: METADATA[code]?.netContent || null,
    reported: METADATA[code]?.reported || null,
    verified: entry.verified !== false,
    catalogLinked: Boolean(product?.id),
    reviewReason: entry.reviewReason || null,
    title,
    url: `/r2/coa/webp/${file}`,
  };
});

coas.sort((a, b) => {
  const byName = a.productName.localeCompare(b.productName);
  if (byName !== 0) return byName;
  return a.strength.localeCompare(b.strength, undefined, { numeric: true });
});

const out = {
  generatedAt: new Date().toISOString(),
  count: coas.length,
  coas,
};

fs.mkdirSync(path.join(root, 'content'), { recursive: true });
fs.writeFileSync(path.join(root, 'content', 'coa-manifest.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log(`Wrote ${coas.length} COA records to content/coa-manifest.json`);
