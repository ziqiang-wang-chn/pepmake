/**
 * GET /r2/:path*
 * Proxies objects from the pepmake-assets R2 bucket.
 * Fallbacks seamlessly to Cloudflare Pages static assets (/public/*) if R2 bucket is empty/unbound.
 */

export async function onRequestGet({ request, params, env }) {
    const pathParts = params.path;
    if (!pathParts || pathParts.length === 0) {
        return new Response('Not Found', {
            status: 404,
            headers: {
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': '*',
            },
        });
    }
    const key = Array.isArray(pathParts) ? pathParts.join('/') : pathParts;

    // 1. Try fetching from Cloudflare R2 bucket if bound and available
    if (env.BUCKET) {
        try {
            const object = await env.BUCKET.get(key);
            if (object) {
                const ext = key.split('.').pop().toLowerCase();
                const contentTypes = {
                    webp: 'image/webp',
                    jpg: 'image/jpeg',
                    jpeg: 'image/jpeg',
                    png: 'image/png',
                    svg: 'image/svg+xml',
                    gif: 'image/gif',
                    pdf: 'application/pdf',
                };
                const contentType = contentTypes[ext] || 'application/octet-stream';

                const headers = new Headers();
                headers.set('Content-Type', contentType);
                headers.set('Cache-Control', 'public, max-age=31536000, immutable');
                headers.set('Access-Control-Allow-Origin', '*');
                headers.set('X-Content-Type-Options', 'nosniff');

                object.writeHttpMetadata(headers);
                return new Response(object.body, { headers });
            }
        } catch (err) {
            console.warn(`[R2] Bucket fetch failed (${err.message}), falling back to static assets`);
        }
    }

    // 2. Fallback to Cloudflare Pages static assets in public/ (dist/)
    if (env.ASSETS) {
        try {
            const url = new URL(request.url);
            const staticAssetUrl = new URL(`/${key}`, url.origin);
            const staticAssetResponse = await env.ASSETS.fetch(new Request(staticAssetUrl, request));
            if (staticAssetResponse.status === 200) {
                return staticAssetResponse;
            }

            // If a product image was requested and not found, fallback to default high-precision vial image
            if (key.startsWith('product/') || key.startsWith('images/')) {
                const fallbackUrl = new URL('/images/high_precision_3d_peptide_vial.png', url.origin);
                const fallbackResponse = await env.ASSETS.fetch(new Request(fallbackUrl, request));
                if (fallbackResponse.status === 200) {
                    return fallbackResponse;
                }
            }
        } catch (err) {
            console.warn(`[R2] Static asset fallback failed: ${err.message}`);
        }
    }

    return new Response('Not Found', {
        status: 404,
        headers: {
            'X-Content-Type-Options': 'nosniff',
            'Access-Control-Allow-Origin': '*',
        },
    });
}
