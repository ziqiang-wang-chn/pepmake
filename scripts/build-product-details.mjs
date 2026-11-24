/** Builds the reviewed editorial layer for product pages. Run with node scripts/build-product-details.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const products = readJson('sql/pepmake_products.json');
const specs = readJson('sql/pepmake_product_specs.json');
const descriptions = readJson('content/product-descriptions.json');
const normalizeSql = fs.readFileSync(path.join(root, 'sql/normalize_products_categories.sql'), 'utf8');
const articleDir = path.join(root, 'content/articles');
const articles = fs.readdirSync(articleDir).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(articleDir, f), 'utf8')));

// ---- catalog normalization (same rules applied to the live D1 table) ----
const nameMap = {};
const catMap = {};
for (const m of normalizeSql.matchAll(/UPDATE products SET name = '([^']*)' WHERE name = '([^']*)'/g)) nameMap[m[2]] = m[1];
for (const m of normalizeSql.matchAll(/UPDATE products SET category = '([^']*)' WHERE category = '([^']*)'/g)) catMap[m[2]] = m[1];

const catalog = products.map((p) => ({
    ...p,
    name: nameMap[p.name] || p.name,
    category: catMap[p.category] || p.category,
}));

const specsBy = {};
for (const s of specs) (specsBy[s.product_id] ||= []).push(s);

const ALIASES = {
    RT: ['LY3437943'], SUR: ['BI 456906'], MAZ: ['IBI362'], CGL: ['AM833'],
    CU: ['Copper Tripeptide-1'], G2: ['Pralmorelin'], SMO: ['GRF 1-29 amide'],
    CND: ['Mod GRF 1-29'], IG: ['Long R3 IGF-I'], '2S': ['Elamipretide'],
    NJ: ['nicotinamide adenine dinucleotide'], ET: ['Epithalon', 'AEDG'], TA: ['thymalfasin'],
    PIN: ['EDR'], TG: ['AEDP'], LAX: ['AED'], VE: ['KED'], MT1: ['NDP-MSH', 'afamelanotide'],
    PT: ['Bremelanotide'], DS: ['delta sleep-inducing peptide'], VP: ['vasoactive intestinal peptide'],
    GTT: ['GSH'], AP: ['FTPP'], RA: ['Cibinetide'], HCG: ['human chorionic gonadotropin'],
    NP8: ['Acetyl Octapeptide-3'], AM: ['5-amino-1-methylquinolinium'], B12: ['cyanocobalamin'],
};

const IDENTITY_NOTES = {
    TB: 'The name TB-500 is used for different materials. The TB10 report is evidence for the sample identified in that report. Ask QA to confirm the material in your lot.',
    CS: 'CagriSema is the name of a separate clinical formulation developed by Novo Nordisk. The catalog blend is identified by its component names and code CS.',
    PT: 'Vyleesi is a branded finished formulation of bremelanotide. This catalog entry is a research material listed as PT-141.',
    TY: 'Ask QA for the lot-specific composition of this preparation.',
};

const SOURCES = {
    TB: [{ label: 'TB-500 terminology in published literature', url: 'https://pubmed.ncbi.nlm.nih.gov/22962027/' }],
    PT: [{ label: 'FDA identity reference for bremelanotide', url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/210557s005lbl.pdf' }],
    CS: [{ label: 'Novo Nordisk clinical formulation reference', url: 'https://www.novonordisk.com/news-and-media/news-and-ir-materials/news-details.html?id=131155' }],
};

// These product photos show a labeled presentation for a single catalog pack.
const PHOTO_PACK = { TA: 10, BB: 10, GTT: 1500 };

const COMPARISONS = [
    ['CU', 'AU'], ['CD', 'CND'], ['MT1', 'MT2'], ['MT2', 'PT'], ['G2', 'G6'], ['G2', 'IP'],
    ['G6', 'IP'], ['RT', 'TR'], ['RT', 'SM'], ['TR', 'SM'], ['TSM', 'SMO'], ['BPC', 'TB'],
    ['2S', 'MS'], ['GLOW', 'KLOW'], ['BB', 'GLOW'], ['CS', 'RC'], ['XA', 'SK'], ['CP', 'TIP'],
    ['TA', 'TY'], ['LL37', 'KP'], ['GTT', 'NJ'], ['ADA', 'XA'], ['HCG', 'KS'], ['NP8', 'CU'],
];

// Blend composition (catalog facts). Multi-component blends cannot be parsed
// from the product name, so they are listed explicitly.
const BLEND_COMPONENTS = {
    BB: ['BPC', 'TB'],
    CP: ['CND', 'IP'],
    TIP: ['TSM', 'IP'],
    CS: ['CGL', 'SM'],
    RC: ['RT', 'CGL'],
    XS: ['XA', 'SK'],
    GLOW: ['TB', 'BPC', 'CU'],
    KLOW: ['TB', 'BPC', 'CU', 'KP'],
};

// Public reports describe historical samples. A null pack leaves the report
// at product level when the PDF does not identify a nominal pack.
const REPORTS = {
    RT: [[20, 'Retatrutide-20mg.pdf'], [30, 'Retatrutide-30mg.pdf'], [40, 'Retatrutide-40mg.pdf']],
    TR: [[null, 'Tirzepatide.pdf']],
    BPC: [[10, 'BPC-10mg.pdf']],
    TB: [[10, 'TB4(Thymosin-Beta-4-Acetate).pdf', '2026/6/15TB10']],
    '2S': [[10, 'SS-31.pdf', '202607052S10']],
    MS: [[40, 'MOTS-C.pdf', '2026/6/14MS40']],
    XA: [[10, 'Semax.pdf', '2026/6/13XA10']],
    ADA: [[10, 'Adamax.pdf', '2026/6/16ADA10']],
    AM: [[10, '5-amino-1mq.pdf', '2026070510AM']],
    AOD: [[null, 'A0D.pdf']],
    CND: [[5, 'CJC-1295-Without-DAC.pdf', '202260705CND5']],
    GLOW: [[70, 'TB10+BPC10+CU50(GLOW).pdf', '20260705BBG70']],
    KLOW: [[80, 'TB10+BPC10+CU50+KPV10(KLOW).pdf', '20260705KL80']],
    CP: [[10, 'CND5+IPA5(CP10).pdf', '2026/6/16CP10']],
};

const GENERAL_ARTICLES = new Set([
    'peptide-coa-guide', 'hplc-vs-mass-spectrometry-peptide-purity', 'how-to-store-peptides',
    'peptide-reconstitution-handling-protocol', 'lab-beginner-peptide-mistakes',
    'peptide-supplier-red-flags', 'how-to-choose-research-peptide-supplier', 'what-are-peptides',
]);
const MISMATCHED_ARTICLES = {
    TB: ['tb-500-research-peptide', 'bpc-157-vs-tb-500'],
    BB: ['bpc-157-vs-tb-500'],
};

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const byId = new Map(catalog.map((p) => [p.id, p]));
const productByNorm = new Map(catalog.map((p) => [norm(p.name), p.id]));
for (const [id, aliases] of Object.entries(ALIASES)) {
    for (const alias of aliases) productByNorm.set(norm(alias), id);
}

const packLabel = (id, amount) => {
    const pack = specsBy[id]?.find((row) => row.specification.startsWith(amount + 'mg/vial '));
    if (!pack) throw new Error('Unknown ' + amount + ' mg pack for ' + id);
    return pack.specification;
};

const details = {};
for (const product of catalog) {
    const { id, name, category } = product;
    const components = BLEND_COMPONENTS[id] || [];
    const comparisons = COMPARISONS.filter((pair) => pair.includes(id)).map((pair) => pair.find((other) => other !== id));
    const containingBlends = Object.keys(BLEND_COMPONENTS).filter((blend) => BLEND_COMPONENTS[blend].includes(id));
    const categoryMatches = catalog.filter((other) => other.id !== id && other.category === category).map((other) => other.id);
    const related = [...new Set([...components, ...comparisons, ...containingBlends, ...categoryMatches])].slice(0, 4)
        .map((relatedId) => ({ id: relatedId, reason: components.includes(relatedId)
            ? 'Listed component of ' + name + '.'
            : containingBlends.includes(relatedId)
                ? 'Catalog blend containing ' + name + '.'
                : categoryMatches.includes(relatedId) ? 'Listed in the same catalog category.' : 'Related research material.' }));

    const articleNotes = {};
    for (const article of articles) {
        if (GENERAL_ARTICLES.has(article.slug) || MISMATCHED_ARTICLES[id]?.includes(article.slug)) continue;
        const ids = String(article.relatedProducts || '').split(',').map((token) => productByNorm.get(norm(token)));
        if (!ids.includes(id)) continue;
        let note = 'Background reading discussing ' + name + '.';
        if (components.length) note = 'Background on the named components or catalog blend.';
        if (id === 'AM') note = 'Background on NAD+ research and the role of NNMT in that context.';
        articleNotes[article.slug] = note;
    }

    details[id] = {
        catalogCode: id,
        description: descriptions[id],
        aliases: ALIASES[id] || [],
        ...(components.length ? { composition: components.map((id) => byId.get(id).name).join(' + ') } : {}),
        ...(IDENTITY_NOTES[id] ? { identityNote: IDENTITY_NOTES[id] } : {}),
        ...(SOURCES[id] ? { sources: SOURCES[id] } : {}),
        ...(PHOTO_PACK[id] ? { photoPack: packLabel(id, PHOTO_PACK[id]) } : {}),
        coa: (REPORTS[id] || []).map(([amount, file, lot]) => ({
            spec: amount == null ? null : packLabel(id, amount),
            label: name + (amount == null ? '' : ' ' + amount + ' mg') + ' sample report',
            url: '/r2/coa/' + file,
            ...(lot ? { lot } : {}),
        })),
        related,
        articles: articleNotes,
    };
}

fs.writeFileSync(path.join(root, 'content/product-details.json'), JSON.stringify(details, null, 2) + '\n');
console.log('Wrote content/product-details.json for ' + Object.keys(details).length + ' products.');
