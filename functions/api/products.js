/**
 * GET /api/products
 * Returns all products with their specs from D1, with image URLs mapped to R2.
 *
 * Enhanced with Cloudflare Cache API for server-side caching.
 * Cache is invalidated when products are updated (via wrangler deploy or manual purge).
 */
import { getSiteUrl } from '../_utils/site-config.js';
import descriptions from '../../content/product-descriptions.json' with { type: 'json' };
import descriptionsEs from '../../content/product-descriptions.es.json' with { type: 'json' };
import descriptionsPt from '../../content/product-descriptions.pt.json' with { type: 'json' };
import descriptionsFr from '../../content/product-descriptions.fr.json' with { type: 'json' };
import descriptionsDe from '../../content/product-descriptions.de.json' with { type: 'json' };

/** Per-locale product short descriptions; English is the fallback. */
const LOCALIZED_DESCRIPTIONS = {
    en: descriptions,
    es: descriptionsEs,
    pt: descriptionsPt,
    fr: descriptionsFr,
    de: descriptionsDe,
};

const CHEMICAL_LABELS = {
    en: { supply: 'Laboratory Consumable', blend: 'Pre-measured Research Blend', compound: 'Research Compound' },
    es: { supply: 'Consumible de laboratorio', blend: 'Mezcla de investigación pre-medida', compound: 'Compuesto de investigación' },
    pt: { supply: 'Consumível de laboratório', blend: 'Mistura de pesquisa pré-medida', compound: 'Composto de pesquisa' },
    fr: { supply: 'Consommable de laboratoire', blend: 'Mélange de recherche pré-dosé', compound: 'Composé de recherche' },
    de: { supply: 'Laborverbrauchsmaterial', blend: 'Vordosierte Forschungsmischung', compound: 'Forschungsverbindung' },
};

/** "pt-BR" / "es-MX" / "de-CH" -> "pt" / "es" / "de"; unknown -> "en". */
function normalizeLocale(raw) {
    const code = String(raw || '').trim().toLowerCase().split(/[-_]/)[0];
    return LOCALIZED_DESCRIPTIONS[code] ? code : 'en';
}

/**
 * Generates a clean URL slug from a product display name, e.g.
 * "BPC157" -> "bpc-157", "CJC-1295 DAC" -> "cjc-1295-dac", "IGF-1LR3" -> "igf-1-lr3".
 */
function slugifyProductName(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/\+/g, ' plus ')
        .replace(/([a-z])(\d)/g, '$1-$2')
        .replace(/(\d)([a-z])/g, '$1-$2')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

export async function onRequestGet(context) {
    try {
        const { request, env } = context;
        const siteUrl = await getSiteUrl(env);
        const url = new URL(request.url);
        const queryParam = (url.searchParams.get('q') || url.searchParams.get('search') || '').trim().toLowerCase();
        const locale = normalizeLocale(url.searchParams.get('locale'));
        const descriptionSet = LOCALIZED_DESCRIPTIONS[locale] || descriptions;

        let productsStmt;
        if (queryParam) {
            const rawQ = `%${queryParam}%`;
            productsStmt = env.DB.prepare(
                `SELECT id, name, abbreviation, description, category, purity, purity_image, tag, is_powder
                 FROM products
                 WHERE lower(name) LIKE ? OR lower(abbreviation) LIKE ? OR lower(id) LIKE ? OR lower(category) LIKE ? OR lower(description) LIKE ?
                 ORDER BY rowid`
            ).bind(rawQ, rawQ, rawQ, rawQ, rawQ);
        } else {
            productsStmt = env.DB.prepare(
                `SELECT id, name, abbreviation, description, category, purity, purity_image, tag, is_powder
                 FROM products ORDER BY rowid`
            );
        }

        const products = await productsStmt.all();

        // Fetch all specs in one query
        const specs = await env.DB.prepare(
            `SELECT id, product_id, specification, price, original_price, unit_weight
             FROM product_specs ORDER BY id`
        ).all();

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
            });
        }

        // Merge products with specs and resolve image URLs
        const result = products.results.map(p => {
            const imageUrl = `/r2/product/${p.id}.webp?v=3`;
            const cleanName = (p.name || '').replace(/[一-龥]/g, '').trim();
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
                    ? CHEMICAL_LABELS[locale].supply
                    : isBlend
                        ? CHEMICAL_LABELS[locale].blend
                        : `${CHEMICAL_LABELS[locale].compound} (${cleanAbbr || p.id})`,
                purity: isSupply ? null : p.purity || null,
                tag: p.tag || '',
                desc: descriptionSet[p.id] || descriptions[p.id] || (p.description || '').replace(/[一-龥]/g, '').trim(),
                tags: isSupply
                    ? ['Laboratory', 'RUO']
                    : isBlend
                        ? ['Blend', 'RUO']
                        : ['Research', 'RUO'],
                purityImage: p.purity_image ? `/r2/images/${p.purity_image}` : null,
                specs: (specsByProduct[p.id] || []).map(s => ({
                    specId: s.specId,
                    qty: s.qty,
                    price: s.price,
                    originalPrice: s.originalPrice,
                    unitWeight: s.unitWeight,
                    abbreviation: p.abbreviation || '',
                    image: null,
                })),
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
