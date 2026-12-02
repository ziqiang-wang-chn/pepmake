/**
 * GET /api/products
 * Returns all products with their specs from D1, with image URLs mapped to R2.
 *
 * Enhanced with Cloudflare Cache API for server-side caching.
 * Cache is invalidated when products are updated (via wrangler deploy or manual purge).
 */
import { cleanProductName, slugifyProductName } from '../_utils/product-slug.js';
import { getSiteUrl } from '../_utils/site-config.js';
import { checkRateLimit } from '../_utils/rate-limit.js';
import descriptions from '../../content/product-descriptions.json' with { type: 'json' };
import { catalogById } from '../../src/data/catalogProducts.js';

/** English labels for generated catalogue copy. */
const CHEMICAL_LABELS = {
    supply: 'Laboratory Consumable',
    blend: 'Pre-measured Research Blend',
    compound: 'Research Compound',
};

export async function onRequestGet(context) {
    try {
        const { request, env } = context;
        const siteUrl = await getSiteUrl(env);
        const url = new URL(request.url);
        const queryParam = (url.searchParams.get('q') || url.searchParams.get('search') || '').trim().toLowerCase();
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (queryParam.length > 64) {
            return new Response(JSON.stringify({ success: false, error: 'Search query is too long.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
            });
        }
        // Typeahead is cheap for one customer and expensive when hammered. The
        // full catalogue is only fetched once per page load.
        const allowed = await checkRateLimit(
            env,
            queryParam ? 'products-search' : 'products-list',
            ip,
            queryParam ? 80 : 240,
            60,
        );
        if (!allowed) {
            return new Response(JSON.stringify({ success: false, error: 'Too many product requests. Please slow down.' }), {
                status: 429,
                headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Retry-After': '60' },
            });
        }
        const descriptionSet = descriptions;

        let productsStmt;
        if (queryParam) {
            // SQLite's LIKE rejects patterns longer than 50 bytes
            // ("LIKE or GLOB pattern too complex"), so a 50+ character search
            // used to 500. instr() has no such limit and matches the same way
            // (substring, case-insensitive after lower()).
            productsStmt = env.DB.prepare(
                `SELECT id, name, abbreviation, description, category, purity, purity_image, tag, is_powder
                 FROM products
                 WHERE instr(lower(name), ?) > 0 OR instr(lower(abbreviation), ?) > 0 OR instr(lower(id), ?) > 0 OR instr(lower(category), ?) > 0 OR instr(lower(description), ?) > 0
                 ORDER BY rowid`
            ).bind(queryParam, queryParam, queryParam, queryParam, queryParam);
        } else {
            productsStmt = env.DB.prepare(
                `SELECT id, name, abbreviation, description, category, purity, purity_image, tag, is_powder
                 FROM products ORDER BY rowid`
            );
        }

        const products = await productsStmt.all();

        // Fetch all specs in one query. stock_status is additive: if the
        // migration has not been applied yet, fall back to the legacy column set
        // so the catalogue never 500s over an optional field.
        let specs;
        try {
            specs = await env.DB.prepare(
                `SELECT id, product_id, specification, price, original_price, unit_weight,
                        COALESCE(stock_status, 'in_stock') AS stock_status
                 FROM product_specs ORDER BY id`
            ).all();
        } catch (error) {
            console.warn('[PRODUCTS] stock_status unavailable, using default in-stock:', error.message);
            specs = await env.DB.prepare(
                `SELECT id, product_id, specification, price, original_price, unit_weight
                 FROM product_specs ORDER BY id`
            ).all();
        }

        // Group specs by product_id
        const specsByProduct = {};
        for (const spec of specs.results) {
            if (!specsByProduct[spec.product_id]) {
                specsByProduct[spec.product_id] = [];
            }
            specsByProduct[spec.product_id].push({
                specId: spec.id,
                qty: spec.specification,
                price: spec.price,
                originalPrice: spec.original_price,
                unitWeight: spec.unit_weight,
                stockStatus: spec.stock_status,
            });
        }

        // Merge products with specs and resolve image URLs
        const result = products.results.map(p => {
            const catalog = catalogById.get(p.id);
            const variantsByLabel = new Map(catalog?.basicInfo.variants.map(variant => [variant.label, variant]));
            const imageUrl = catalog
                ? `/r2/product/${catalog.basicInfo.variants[0].catalogCode}-512.webp`
                : `/r2/product/${p.id}.webp?v=3`;
            const cleanName = cleanProductName(p.name);
            const cleanAbbr = (p.abbreviation || '').replace(/[一-龥]/g, '').trim();
            const isSupply = p.category === 'lab-supplies';
            const isBlend = /blend/i.test(cleanName);

            return {
                id: p.id,
                name: cleanName,
                slug: slugifyProductName(cleanName),
                abbreviation: cleanAbbr,
                category: p.category,
                isPowder: p.is_powder === 1,
                image: imageUrl,
                chemical: isSupply
                    ? CHEMICAL_LABELS.supply
                    : isBlend
                        ? CHEMICAL_LABELS.blend
                        : `${CHEMICAL_LABELS.compound} (${cleanAbbr || p.id})`,
                purity: isSupply ? null : p.purity || null,
                tag: p.tag || '',
                desc: descriptionSet[p.id] || descriptions[p.id] || (p.description || '').replace(/[一-龥]/g, '').trim(),
                tags: isSupply
                    ? ['Laboratory', 'RUO']
                    : isBlend
                        ? ['Blend', 'RUO']
                        : ['Research', 'RUO'],
                purityImage: p.purity_image ? `/r2/images/${p.purity_image}` : null,
                specs: (specsByProduct[p.id] || []).map(s => {
                    const variant = variantsByLabel.get(s.qty);
                    return {
                    specId: s.specId,
                    qty: s.qty,
                    price: s.price,
                    originalPrice: s.originalPrice,
                    unitWeight: s.unitWeight,
                    stockStatus: s.stockStatus,
                    abbreviation: p.abbreviation || '',
                    image: null,
                    ...(variant && {
                        catalogCode: variant.catalogCode,
                        quantityPerVial: variant.quantityPerVial,
                        unit: variant.unit,
                        vialsPerPack: variant.vialsPerPack,
                        currency: variant.currency,
                        form: variant.form,
                    }),
                    };
                }),
            };
        });

        const response = new Response(JSON.stringify({ success: true, products: result }), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': siteUrl,
                'Access-Control-Allow-Methods': 'GET, OPTIONS',
                'Cache-Control': 'public, max-age=300',
                'X-Content-Type-Options': 'nosniff',
                'X-Frame-Options': 'DENY',
                'Referrer-Policy': 'strict-origin-when-cross-origin',
                'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
            },
        });

        return response;
    } catch (err) {
        console.error(`[PRODUCTS] Error: ${err.message}`, err.stack);
        return new Response(JSON.stringify({
            success: false,
            error: 'An unexpected error occurred.'
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
