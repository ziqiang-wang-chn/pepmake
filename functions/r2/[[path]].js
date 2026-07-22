/**
 * GET /r2/:path*
 * Proxies objects from the pepmake-assets R2 bucket.
 *
 * MEDIUM FIX #14: Does not echo user input in error responses.
 */

export async function onRequestGet({ params, env }) {
    const pathParts = params.path;
    if (!pathParts || pathParts.length === 0) {
        return new Response('Not Found', {
            status: 404,
            headers: {
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': 'https://pepmake.com',
            },
        });
    }
    const key = Array.isArray(pathParts) ? pathParts.join('/') : pathParts;

    try {
        const object = await env.BUCKET.get(key);

        if (!object) {
            // MEDIUM FIX #14: Generic error, no path reflection
            return new Response('Not Found', {
                status: 404,
                headers: {
                    'X-Content-Type-Options': 'nosniff',
                    'Access-Control-Allow-Origin': 'https://pepmake.com',
                },
            });
        }

        // Detect content type from extension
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
        headers.set('Access-Control-Allow-Origin', 'https://pepmake.com');
        headers.set('X-Content-Type-Options', 'nosniff');

        object.writeHttpMetadata(headers);

        return new Response(object.body, { headers });
    } catch (err) {
        console.error(`[R2] Error fetching asset: ${err.message}`);
        return new Response('Internal Server Error', {
            status: 500,
            headers: {
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': 'https://pepmake.com',
            },
        });
    }
}
