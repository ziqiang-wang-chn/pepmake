/**
 * GET /api/wholesale
 * Direct API endpoint for streaming or downloading the wholesale catalog PDF.
 * Supports:
 * - GET /api/wholesale               -> Stream PDF inline
 * - GET /api/wholesale?download=1    -> Download attachment
 */

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const isDownload = url.searchParams.has('download');

    // 1. Try Cloudflare R2 bucket if bound
    if (env.BUCKET) {
        try {
            const object = await env.BUCKET.get('wholesale.pdf');
            if (object) {
                const headers = new Headers();
                headers.set('Content-Type', 'application/pdf');
                headers.set('Content-Disposition', isDownload 
                    ? 'attachment; filename="PEPMAKE-Wholesale-Catalog.pdf"' 
                    : 'inline; filename="PEPMAKE-Wholesale-Catalog.pdf"');
                headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                headers.set('Cache-Control', 'public, max-age=86400, must-revalidate');
                return new Response(object.body, { headers });
            }
        } catch (err) {
            console.warn('[API WHOLESALE] R2 bucket fetch failed:', err.message);
        }
    }

    // 2. Fallback to Cloudflare Pages static assets (/public/* in dist/)
    if (env.ASSETS) {
        try {
            const assetUrl = new URL('/r2/wholesale.pdf', url.origin);
            const assetRes = await env.ASSETS.fetch(new Request(assetUrl, request));
            if (assetRes.status === 200) {
                const headers = new Headers(assetRes.headers);
                headers.set('Content-Type', 'application/pdf');
                headers.set('Content-Disposition', isDownload 
                    ? 'attachment; filename="PEPMAKE-Wholesale-Catalog.pdf"' 
                    : 'inline; filename="PEPMAKE-Wholesale-Catalog.pdf"');
                headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                headers.set('Cache-Control', 'public, max-age=86400, must-revalidate');
                return new Response(assetRes.body, { headers });
            }
        } catch (err) {
            console.warn('[API WHOLESALE] Asset fetch failed:', err.message);
        }
    }

    return new Response(JSON.stringify({ error: 'Wholesale catalog PDF not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
    });
}
