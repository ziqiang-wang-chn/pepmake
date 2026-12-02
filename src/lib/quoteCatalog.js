// Shared catalogue helpers for the customer-facing quote page (/quote).
// Everything here is derived from the live /api/products payload so the page
// never invents a price, pack size or sellable state of its own.

export const normalizeCode = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '');

// Customer shorthand that is ambiguous as a raw prefix (for example "sema"
// starts both Semax and Semaglutide). These resolve to the intended catalogue
// family before the generic prefix matcher runs.
const PRODUCT_ALIASES = {
    reta: 'RT',
    tesa: 'TSM',
    sema: 'SM',
    tirz: 'TR',
    cagri: 'CGL',
    mots: 'MS',
    ss31: '2S',
    bpc: 'BPC',
    tb500: 'TB',
};

export const isSaleableSpec = spec =>
    spec &&
    spec.stockStatus !== 'out_of_stock' &&
    spec.price != null &&
    Number.isFinite(Number(spec.price)) &&
    Number(spec.price) >= 0;

/**
 * Parse "20mg/vial x 10 vials", "5ml/vial x 10 vials", "5000IU/vial x 10 vials".
 * Returns strength (number), strengthUnit, vials per box and a package descriptor.
 */
export function specMeta(spec) {
    const text = String(spec?.qty ?? '').trim();
    const strengthMatch = text.match(/(\d+(?:[.,]\d+)?)/);
    const strength = spec?.catalogCode ? spec.quantityPerVial ?? null : strengthMatch ? Number(strengthMatch[1].replace(',', '.')) : null;
    const unitMatch = text.match(/\d+(?:[.,]\d+)?\s*(mg|mcg|ml|iu|g)\b/i);
    const strengthUnit = spec?.unit?.toLowerCase() || (unitMatch ? unitMatch[1].toLowerCase() : 'mg');
    const packMatch = text.match(/\bx\s*(\d+)\s*vials?/i) || text.match(/(\d+)\s*vials?/i);
    const vials = spec?.vialsPerPack ?? (packMatch ? Number(packMatch[1]) : null);
    return { strength, strengthUnit, vials, text };
}

export function packageParts(spec) {
    const { strength, strengthUnit, vials } = specMeta(spec);
    return { strength, strengthUnit, vials };
}

function productKeys(product) {
    const code = String(product.abbreviation || product.id || '').trim();
    return {
        code,
        keys: [code, product.id].filter(Boolean).map(normalizeCode),
        names: [product.name].filter(Boolean).map(normalizeCode),
    };
}

/**
 * Build a flat list of sellable catalogue entries plus lookup maps.
 * A key is product based; spec selection is always an explicit second step.
 */
export function buildCatalog(products) {
    const entries = [];
    const productsById = new Map();
    const productByKey = new Map();
    const entriesBySku = new Map();
    const familyCandidates = new Map();

    for (const product of Array.isArray(products) ? products : []) {
        if (!product || !product.id) continue;
        const { code, keys, names } = productKeys(product);
        const record = {
            id: product.id,
            code,
            name: String(product.name || code),
            chemical: product.chemical || '',
            image: product.image || '',
            specs: [],
        };
        productsById.set(product.id, record);
        for (const key of keys) productByKey.set(key, record);
        for (const name of names) {
            if (!productByKey.has(name)) productByKey.set(name, record);
        }

        for (const spec of Array.isArray(product.specs) ? product.specs : []) {
            const meta = specMeta(spec);
            const entry = {
                key: `${product.id}:${spec.specId ?? spec.qty}`,
                productId: product.id,
                code,
                name: record.name,
                chemical: record.chemical,
                image: record.image,
                specId: spec.specId ?? null,
                sku: spec.catalogCode || null,
                specLabel: String(spec.qty || ''),
                strength: meta.strength,
                strengthUnit: meta.strengthUnit,
                vials: meta.vials,
                priceCents: Math.round(Number(spec.price) * 100),
                unitWeight: Number(spec.unitWeight) || 0.12,
                saleable: isSaleableSpec(spec),
                stockStatus: spec.stockStatus || 'in_stock',
            };
            entries.push(entry);
            record.specs.push(entry);
            if (entry.sku) entriesBySku.set(normalizeCode(entry.sku), entry);
            if (entry.sku && meta.strength != null) {
                const sku = normalizeCode(entry.sku);
                const size = String(meta.strength);
                const family = sku.endsWith(size) ? sku.slice(0, -size.length)
                    : sku.startsWith(size) ? sku.slice(size.length) : '';
                if (family && !/^\d+$/.test(family)) {
                    const owners = familyCandidates.get(family) || new Set();
                    owners.add(record);
                    familyCandidates.set(family, owners);
                }
            }
        }
    }

    const entriesByKey = new Map(entries.map(entry => [entry.key, entry]));
    for (const [family, owners] of familyCandidates) {
        if (owners.size === 1 && !productByKey.has(family)) productByKey.set(family, owners.values().next().value);
    }
    return { entries, productsById, productByKey, entriesByKey, entriesBySku };
}

/**
 * Resolve a free-text product token such as "RT20", "rt 20", "Retatrutide 20".
 * Product identity is never taken from the token alone: only an id that exists
 * in this catalogue is returned.
 */
export function lookupProduct(catalog, rawToken) {
    const raw = String(rawToken ?? '').trim();
    if (!raw || !catalog) return { product: null, strength: null };
    const key = normalizeCode(raw);
    const entry = catalog.entriesBySku?.get(key);
    if (entry) return { product: catalog.productsById.get(entry.productId), strength: entry.strength, entry };

    const direct = catalog.productByKey.get(key);
    if (direct) return { product: direct, strength: null };

    const alias = PRODUCT_ALIASES[key];
    if (alias) {
        const product = catalog.productByKey.get(normalizeCode(alias));
        if (product) return { product, strength: null };
    }

    // "<code><strength>" such as RT20 or BPC157.
    const suffix = key.match(/^(.*?)(\d+(?:\.\d+)?)$/);
    if (suffix && suffix[1]) {
        const product = catalog.productByKey.get(suffix[1])
            || catalog.productByKey.get(normalizeCode(PRODUCT_ALIASES[suffix[1]]));
        if (product) return { product, strength: Number(suffix[2]) };
        // Code may itself contain digits: retry by trimming one character groups.
        for (let cut = key.length - 1; cut >= 3; cut -= 1) {
            const head = key.slice(0, cut);
            const tail = key.slice(cut);
            if (!/^\d+(?:\.\d+)?$/.test(tail)) continue;
            const candidate = catalog.productByKey.get(head);
            if (candidate) return { product: candidate, strength: Number(tail) };
        }
    }

    // Product name with a strength suffix, e.g. "retatrutide20".
    for (const [nameKey, product] of catalog.productByKey) {
        if (key.startsWith(nameKey) && key.length > nameKey.length) {
            const tail = key.slice(nameKey.length);
            if (/^\d+(?:\.\d+)?$/.test(tail)) return { product, strength: Number(tail) };
        }
    }

    // Common customer shorthand: "Reta", "tesa", "sema", "tirz".
    // Choose the shortest matching catalogue name so a family such as
    // Retatrutide resolves to RT before its combination product.
    if (key.length >= 4) {
        const matches = [...catalog.productsById.values()]
            .map(product => {
                const name = normalizeCode(product.name);
                const code = normalizeCode(product.code);
                const starts = name.startsWith(key) || code.startsWith(key);
                return starts ? { product, name } : null;
            })
            .filter(Boolean)
            .sort((a, b) => a.name.length - b.name.length);
        if (matches.length) return { product: matches[0].product, strength: null };
    }

    return { product: null, strength: null };
}

/**
 * Typeahead suggestions from the catalogue already loaded by the page.
 * Local matching is intentional: it is instant, works while the network is
 * flaky, and avoids hammering /api/products on every keystroke.
 */
export function searchCatalog(catalog, rawQuery) {
    const key = normalizeCode(rawQuery);
    if (!catalog || key.length < 2) return [];
    const exact = lookupProduct(catalog, rawQuery).product;
    const scored = [];

    for (const product of catalog.productsById.values()) {
        const code = normalizeCode(product.code);
        const name = normalizeCode(product.name);
        let score = 0;
        if (exact && exact.id === product.id) score = 100;
        else if (code === key) score = 95;
        else if (name === key) score = 90;
        else if (code.startsWith(key)) score = 82;
        else if (name.startsWith(key)) score = 74;
        else if (name.includes(key)) score = 60;

        if (!score) continue;
        const specs = product.specs
            .filter(spec => spec.saleable)
            .map(spec => ({ price: spec.priceCents / 100, stockStatus: 'in_stock' }));
        scored.push({
            score,
            suggestion: {
                id: product.id,
                name: product.name,
                abbreviation: product.code,
                chemical: product.chemical,
                specs,
            },
        });
    }

    return scored
        .sort((a, b) => b.score - a.score || a.suggestion.name.localeCompare(b.suggestion.name))
        .slice(0, 6)
        .map(item => item.suggestion);
}

export function specsForProduct(catalog, productId) {
    const product = catalog?.productsById.get(productId);
    return product ? product.specs : [];
}

export function saleableSpecsForProduct(catalog, productId) {
    return specsForProduct(catalog, productId).filter(spec => spec.saleable);
}

export function findSpecByStrength(specs, strength) {
    if (!Array.isArray(specs) || strength == null) return [];
    return specs.filter(spec => spec.strength != null && Math.abs(spec.strength - strength) < 0.0001);
}

export function strengthLabel(entry) {
    if (!entry || entry.strength == null) return '';
    return `${entry.strength} ${entry.strengthUnit}`;
}

export function codeLabel(entry) {
    if (!entry) return '';
    return entry.sku || entry.code + (entry.strength != null ? String(entry.strength) : '');
}

export function quoteProductLine(quantity, code) {
    return `${String(quantity).padStart(2, '0')} ${String(code).trim().toUpperCase()}`;
}

export const moneyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = cents => moneyFormatter.format((Number(cents) || 0) / 100);
