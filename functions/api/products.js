/**
 * GET /api/products
 * Returns all products with their specs from D1, with image URLs mapped to R2.
 *
 * Enhanced with Cloudflare Cache API for server-side caching.
 * Cache is invalidated when products are updated (via wrangler deploy or manual purge).
 */

import { jsonResponse, errorResponse } from '../_utils/response.js';

export async function onRequestGet(context) {
    try {
        const { request, env } = context;
        const url = new URL(request.url);
        const queryParam = (url.searchParams.get('q') || url.searchParams.get('search') || '').trim().toLowerCase();

        // Build cache key (unique per search query)
        const cacheKey = new Request(`${url.origin}/api/products${queryParam ? `?q=${queryParam}` : ''}`, request);
        const cache = caches.default;

        // Check Cloudflare Cache first
        let cachedResponse = await cache.match(cacheKey);
        if (cachedResponse) {
            // Return cached response with HIT indicator
            const headers = new Headers(cachedResponse.headers);
            headers.set('X-Cache-Status', 'HIT');
            return new Response(cachedResponse.body, { headers });
        }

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
            const imageUrl = `/r2/product/${p.id}.webp`;
            const cleanName = (p.name || '').replace(/[一-龥]/g, '').trim();
            const cleanAbbr = (p.abbreviation || '').replace(/[一-龥]/g, '').trim();

            return {
                id: p.id,
                name: cleanName,
                abbreviation: cleanAbbr,
                category: p.category,
                isPowder: p.is_powder === 1,
                image: imageUrl,
                chemical: cleanAbbr ? `Research Compound (${cleanAbbr})` : (p.category ? `${p.category} Compound` : 'Research Grade Compound'),
                purity: p.purity || '>99.0% Purity',
                badge: 'In Stock',
                tag: p.tag || '',
                slogan: `"Premium grade ${cleanName} validation."`,
                desc: (p.description || `High stability ${cleanName} lyophilized formulation. Verified by HPLC & Mass Spectrometry standards.`).replace(/[一-龥]/g, '').trim(),
                tags: ['Research', 'HPLC Verified', 'GMP Grade'],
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
                'Access-Control-Allow-Origin': 'https://pepmake.com',
                'Access-Control-Allow-Methods': 'GET, OPTIONS',
                'Cache-Control': 'public, max-age=300',      // Browser cache: 5 min
                'CDN-Cache-Control': 'public, max-age=600',  // CDN cache: 10 min
                'X-Cache-Status': 'MISS',
                'X-Content-Type-Options': 'nosniff',
                'X-Frame-Options': 'DENY',
                'Referrer-Policy': 'strict-origin-when-cross-origin',
                'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
            },
        });

        // Store in Cloudflare Cache for 5 minutes
        context.waitUntil(cache.put(cacheKey, response.clone()));

        return response;
    } catch (err) {
        console.error(`[PRODUCTS] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
