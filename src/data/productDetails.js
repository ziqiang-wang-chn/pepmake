import rawDetails from '../../content/product-details.json' with { type: 'json' };
import rawSpecSheets from '../../content/product-spec-sheets.json' with { type: 'json' };
import specPhotos from '../../content/product-spec-photos.json' with { type: 'json' };
import { catalogById, catalogIdBySku } from './catalogProducts.js';

/**
 * Per-product content layer for the product detail page.
 *
 * The products API supplies current pack labels, prices and product images.
 * The editorial layer supplies reviewed descriptions and archived reports.
 */
export const PRODUCT_DETAILS = rawDetails;

/**
 * Reviewed identity fields (compound, CAS, molecular weight, form, storage) and
 * the authored product FAQ, transcribed from the public product pages.
 *
 * The file is matched on catalog code, abbreviation or display name, so a product
 * keeps its sheet even if its internal code changes. Fields the source did not
 * publish are omitted rather than filled with a guess.
 */
export const SPEC_SHEETS = rawSpecSheets.products || {};

const sheetKey = (value) => String(value || '')
    .replace(/[^\x20-\x7E]+/g, ' ')
    .toLowerCase()
    .replace(/\+/g, ' plus ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const SPEC_SHEET_INDEX = (() => {
    const index = new Map();
    Object.entries(SPEC_SHEETS).forEach(([slug, sheet]) => {
        index.set(slug, sheet);
        (sheet.keys || []).forEach((key) => {
            if (key && !index.has(key)) index.set(key, sheet);
        });
    });
    return index;
})();

/** Identity sheet for a product record, matched on id, abbreviation or name. */
export function getSpecSheet(product) {
    if (!product) return null;
    const catalog = catalogById.get(product.id);
    if (catalog) return { ...catalog.productIdentity, faqs: catalog.faq };
    return [product.id, product.abbreviation, product.name]
        .map(sheetKey)
        .filter(Boolean)
        .map((key) => SPEC_SHEET_INDEX.get(key))
        .find(Boolean) || null;
}

const SPEC_SHEET_FIELDS = [
    ['compound', 'Compound'],
    ['cas', 'CAS number'],
    ['molecularWeight', 'Molecular weight'],
    ['molecularFormula', 'Molecular formula'],
    ['form', 'Form'],
    ['storage', 'Storage'],
    ['material', 'Material'],
    ['capacity', 'Capacity'],
];

/** Rows for the identity grid; unpublished fields are skipped. */
export function specSheetRows(product) {
    const sheet = getSpecSheet(product);
    if (!sheet) return [];
    return SPEC_SHEET_FIELDS
        .filter(([key]) => Boolean(sheet[key]))
        .map(([key, label]) => ({ label, value: sheet[key] }));
}

/** schema.org PropertyValue entries for the Product JSON-LD. */
export function specSheetProperties(product) {
    return specSheetRows(product).map(({ label, value }) => ({
        '@type': 'PropertyValue',
        name: label,
        value,
    }));
}

/** Authored FAQ for this product, appended after the live pack questions. */
export function specSheetFaqs(product) {
    const sheet = getSpecSheet(product);
    return Array.isArray(sheet?.faqs) ? sheet.faqs : [];
}

export const CATEGORY_LABELS = {
    'glp-1-research': 'GLP-1 & Metabolic Research',
    'tissue-repair-research': 'Tissue Repair Research',
    'copper-peptide-research': 'Copper Peptide Research',
    'growth-hormone-research': 'Growth Hormone Research',
    'mitochondrial-research': 'Mitochondrial Research',
    'longevity-research': 'Longevity Research',
    'melanocortin-research': 'Melanocortin Research',
    'neuropeptide-research': 'Neuropeptide Research',
    'antimicrobial-research': 'Antimicrobial Research',
    'antioxidant-research': 'Antioxidant Research',
    'nootropic-research': 'Nootropic Research',
    'metabolic-research': 'Metabolic Research',
    'hormone-research': 'Hormone Research',
    'dermal-research': 'Dermal Research',
    'research-blends': 'Research Blends',
    'lab-supplies': 'Lab Supplies',
};

export function getProductDetails(id) {
    const catalog = catalogById.get(id);
    if (!catalog) return PRODUCT_DETAILS[id] || null;
    return {
        ...catalog,
        catalogCode: catalog.basicInfo.catalogCode,
        aliases: catalog.basicInfo.aliases || [],
        identityNote: catalog.productIdentity.identityNote,
        related: [...new Map(catalog.relatedProducts
            .map(item => [catalogIdBySku.get(item.catalogCode), item.reason])
            .filter(([relatedId]) => relatedId && relatedId !== id))]
            .map(([relatedId, reason]) => ({ id: relatedId, reason })),
        articles: Object.fromEntries(catalog.relatedArticles.map(item => [item.slug, item.reason])),
    };
}

export const categoryLabel = (slug) => CATEGORY_LABELS[slug] || (slug ? String(slug).replace(/-/g, ' ') : 'Catalog');

const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Parses a specification string such as "5mg/vial x 10 vials" or
 * "10000IU/vial x 10 vials". Returns nulls when the string does not match,
 * so the UI can fall back to the raw label instead of inventing numbers.
 */
export function parseSpec(spec) {
    const label = typeof spec === 'string' ? spec : spec?.qty;
    const price = spec?.price == null || spec.price === '' ? null : Number(spec.price);
    const match = String(label || '').match(/^\s*(\d+(?:\.\d+)?)\s*(mg|ml|iu)\s*(?:\/\s*vial\s*)?[x×*]\s*(\d+)\s*vials?\s*$/i);
    const amount = spec?.quantityPerVial ?? (match ? Number(match[1]) : null);
    const unit = spec?.unit ?? (match ? ({ mg: 'mg', ml: 'mL', iu: 'IU' })[match[2].toLowerCase()] : null);
    const vials = spec?.vialsPerPack ?? (match ? Number(match[3]) : null);
    const perVial = price != null && vials ? price / vials : null;
    const total = amount && vials ? amount * vials : null;
    const perUnit = price != null && total ? price / total : null;
    return { label, price, amount, unit, vials, perVial, perUnit, total };
}

// Catalogue prices are whole US dollars: render them without cents everywhere.
export const formatMoney = (value, digits = 0) =>
    Number.isFinite(value) ? new Intl.NumberFormat('en-US', {
        style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: digits,
    }).format(value) : '—';

/** Whole-dollar price for cards, dropdowns and cart rows. */
export const money = (value) => formatMoney(Number(value));

/** Per-vial / per-mg figures are derived, so they keep up to two decimals. */
export const formatRate = (value, digits = 2) => formatMoney(Number(value), digits);

/** Archived sample report for this exact pack label. */
export function coaForPack(details, specLabel) {
    return details?.coa?.find((entry) => specLabel && entry.spec === specLabel) || null;
}

export function productPhoto(product, spec) {
    const photoPack = getProductDetails(product.id)?.photoPack;
    const src = spec?.image || (!photoPack || photoPack === spec?.qty ? product.image : null);
    return typeof src === 'string' ? src.replace('/r2/product/catalog-', '/r2/product/') : src;
}

export function productPhotoSources(product, spec) {
    const { amount, unit } = parseSpec(spec);
    const sku = String(spec?.catalogCode || (unit && specPhotos[product.id]?.[`${amount}${unit.toLowerCase()}`]) || '')
        .replace(/^catalog-/, '');
    if (sku) {
        const base = `/r2/product/${sku}`;
        return {
            src: `${base}-512.webp`,
            srcSet: [192, 384, 512].map(width => `${base}-${width}.webp ${width}w`).join(', '),
            full: `${base}.webp`,
        };
    }

    const src = productPhoto(product, spec);
    const base = src?.startsWith('/r2/product/') && src.split('?')[0].replace(/\.webp$/, '');
    return {
        src,
        srcSet: base ? `${base}-192.webp 192w, ${base}-384.webp 384w, ${src} 512w` : undefined,
        full: src,
    };
}

export function productPackFaqs(product, spec) {
    const { label, price, vials, perVial } = parseSpec(spec);
    const pricing = Number.isFinite(price) ? [{
        q: 'What does the selected box cost?',
        a: `${product.name} (${label}) is ${formatMoney(price)} per box${vials ? `, with ${vials} vials at ${formatRate(perVial)} per vial` : ''}.`,
    }] : [];
    return [...pricing, {
        q: 'How can I verify the batch documentation?',
        a: `Give QA the catalog code ${product.id}, the exact pack, and the lot number if available. Published reports identify their tested samples.`,
    }];
}

/** True when an article's related_products lists this product (name or alias). */
export function articleMatchesProduct(article, product, details) {
    const tokens = String(article?.related_products || article?.relatedProducts || '')
        .split(',')
        .map((token) => normalize(token))
        .filter(Boolean);
    if (!tokens.length) return false;
    const names = [product?.name, ...(details?.aliases || [])].map(normalize).filter(Boolean);
    return tokens.some((token) => names.includes(token));
}

let articlePromise = null;

/** Loads the article index once per browser session. */
export function loadArticles() {
    if (!articlePromise) {
        articlePromise = fetch('/api/articles?limit=100')
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => (data && data.success && Array.isArray(data.articles) ? data.articles : []))
            .catch(() => []);
    }
    return articlePromise;
}

export const GENERAL_GUIDES = [
    {
        slug: 'peptide-coa-guide',
        note: 'How to identify the sample or lot and interpret the tests listed on a certificate of analysis.',
    },
];
