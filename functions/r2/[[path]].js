/**
 * GET /r2/:path*
 * Proxies objects from the pepmake-assets R2 bucket.
 * Legacy paths may fall back to Cloudflare Pages static assets.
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
    const r2OnlyImage = /^(?:favicon\.svg|images\/(?:hero_pepmake_lab_kit\.webp|cap-chart-p01-13mm\.(?:png|webp)|(?:feedback|proof)\/[\w.-]+\.webp)|(?:research|chejian|media|video)\/[\w.-]+\.webp)$/.test(key);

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
                // Apply the object's own stored metadata (cache-control, custom
                // disposition, etc.) first...
                object.writeHttpMetadata(headers);
                // ...then ENFORCE our extension whitelist so a client-supplied
                // MIME (e.g. text/html uploaded as a payment proof) can never
                // be served as executable content from this origin.
                headers.set('Content-Type', contentType);
                if (ext === 'pdf') {
                    headers.set('Content-Disposition', 'inline');
                    headers.set('X-Frame-Options', 'SAMEORIGIN');
                }
                // User-uploaded files (payment proofs, custom synthesis specs)
                // are force-downloaded to prevent stored XSS.
                if (key.startsWith('payment-proofs/') || key.startsWith('custom-specs/')) {
                    headers.set('Content-Type', 'application/octet-stream');
                    headers.set('Content-Disposition', 'attachment');
                }
                headers.set('Cache-Control', 'public, max-age=31536000, immutable');
                headers.set('Access-Control-Allow-Origin', '*');
                headers.set('X-Content-Type-Options', 'nosniff');

                return new Response(object.body, { headers });
            }
        } catch (err) {
            console.warn(`[R2] Bucket fetch failed (${err.message})`);
        }
    }

    // 2. Fallback to Cloudflare Pages static assets in public/ (dist/).
    //    Bundled assets live under public/r2/..., so check both the bare key
    //    and the original /r2/<key> path.
    if (!r2OnlyImage && env.ASSETS) {
        const url = new URL(request.url);
        const staticPaths = [`/${key}`, `/r2/${key}`];
        for (const assetPath of staticPaths) {
            try {
                const staticAssetUrl = new URL(assetPath, url.origin);
                const staticAssetResponse = await env.ASSETS.fetch(new Request(staticAssetUrl, request));
                // Only serve a real file. Pages answers unmatched paths with the SPA
                // shell (index.html, status 200), which would turn a missing R2 object
                // into a fake 200 HTML page instead of a 404.
                const assetType = staticAssetResponse.headers.get('Content-Type') || '';
                if (staticAssetResponse.status === 200 && !assetType.includes('text/html')) {
                    return staticAssetResponse;
                }
            } catch (err) {
                console.warn(`[R2] Static asset fallback failed (${assetPath}): ${err.message}`);
            }
        }
    }

    return new Response('Not Found', {
        status: 404,
        headers: {
            'X-Content-Type-Options': 'nosniff',
            'Access-Control-Allow-Origin': '*',
            // Never let a missing object be cached at the edge; a later upload
            // must not keep serving a stale 404.
            'Cache-Control': 'no-store',
        },
    });
}
