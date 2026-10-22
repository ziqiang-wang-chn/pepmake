/**
 * Cloudflare Pages Function: /partner/wholesale/[[action]]
 * 
 * Provides confidential B2B access to the wholesale catalog PDF:
 * - /partner/wholesale                   -> Serves interactive Preview & Download Portal
 * - /partner/wholesale?download=1        -> Force file download (attachment)
 * - /partner/wholesale/download          -> Force file download (attachment)
 * - /partner/wholesale/preview           -> Raw PDF stream (inline)
 * - /partner/wholesale/wholesale.pdf     -> Raw PDF file (inline)
 * 
 * Excluded from search engines (noindex, nofollow).
 * Not displayed in any public site navigation.
 */

export async function onRequestGet(context) {
    const { request, params, env } = context;
    const url = new URL(request.url);

    // Determine requested action
    const actionSegments = params.action;
    const action = Array.isArray(actionSegments) 
        ? actionSegments.join('/').toLowerCase() 
        : (actionSegments || '').toLowerCase();

    const isDownload = action === 'download' || 
                       url.searchParams.has('download') || 
                       url.searchParams.get('action') === 'download';

    const isRawPdf = action === 'raw' || 
                     action === 'preview' || 
                     action === 'wholesale.pdf' || 
                     action === 'catalog.pdf' || 
                     url.searchParams.has('raw') || 
                     url.searchParams.has('pdf');

    // 1. If download or raw PDF requested, serve binary stream
    if (isDownload || isRawPdf) {
        // Try Cloudflare R2 bucket first if bound
        if (env.BUCKET) {
            try {
                const object = await env.BUCKET.get('wholesale.pdf');
                if (object) {
                    const headers = new Headers();
                    headers.set('Content-Type', 'application/pdf');
                    headers.set('Content-Disposition', isDownload 
                        ? 'attachment; filename="PEPMAKE-Wholesale-Catalog.pdf"' 
                        : 'inline; filename="PEPMAKE-Wholesale-Catalog.pdf"');
                    headers.set('X-Frame-Options', 'SAMEORIGIN');
                    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                    headers.set('Cache-Control', 'public, max-age=86400, must-revalidate');
                    return new Response(object.body, { headers });
                }
            } catch (err) {
                console.warn('[WHOLESALE] R2 bucket fetch failed:', err.message);
            }
        }

        // Fallback to Cloudflare Pages static assets (/public/* in dist/)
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
                    headers.set('X-Frame-Options', 'SAMEORIGIN');
                    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
                    headers.set('Cache-Control', 'public, max-age=86400, must-revalidate');
                    return new Response(assetRes.body, { headers });
                }
            } catch (err) {
                console.warn('[WHOLESALE] Asset fetch failed:', err.message);
            }
        }

        return new Response('PDF document not found', {
            status: 404,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
    }

    // 2. Default: Serve HTML Portal Page from static assets
    if (env.ASSETS) {
        try {
            const htmlUrl = new URL('/partner/wholesale/index.html', url.origin);
            const htmlRes = await env.ASSETS.fetch(new Request(htmlUrl, request));
            if (htmlRes.status === 200) {
                const headers = new Headers(htmlRes.headers);
                headers.set('Content-Type', 'text/html; charset=utf-8');
                headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
                headers.set('Cache-Control', 'public, max-age=3600, must-revalidate');
                return new Response(htmlRes.body, { headers });
            }
        } catch (err) {
            console.warn('[WHOLESALE] Static portal fetch failed:', err.message);
        }
    }

    // If ASSETS binding not available, return minimal clean fallback
    return new Response(
        `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>PEPMAKE Wholesale</title></head><body style="background:#0b0f19;color:#fff;font-family:sans-serif;padding:40px;text-align:center;"><h1>PEPMAKE™ Wholesale Catalog</h1><p style="margin:20px 0;"><a href="/r2/wholesale.pdf" style="color:#2dd4bf;font-size:1.2rem;text-decoration:none;">📄 View / Download wholesale.pdf</a></p></body></html>`,
        { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' } }
    );
}
