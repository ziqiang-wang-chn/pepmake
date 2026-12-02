export function notFoundPage(request, article = false) {
    const title = 'Page not found';
    const description = 'The address may have changed.';
    const destination = article ? '/blog' : '/';
    const link = article ? 'Back to the research library' : 'Back to the homepage';
    const quickLinks = article
        ? [
            ['/blog', 'Research library'],
            ['/products', 'Peptide catalog'],
            ['/quality', 'Certificates of analysis'],
        ]
        : [
            ['/products', 'Peptide catalog'],
            ['/quality', 'Certificates of analysis'],
            ['/blog', 'Research library'],
            ['/faq', 'FAQ'],
        ];
    const links = quickLinks
        .map(([href, text]) => `<li><a href="${href}">${text}</a></li>`)
        .join('');
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex, follow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | PEPMAKE</title>
<style>
body{margin:0;font:1rem/1.5 system-ui,sans-serif;background:#f5f7f6;color:#0f172a}
main{max-width:36rem;margin:clamp(2rem,12vh,7rem) auto;padding:1.5rem}
a{display:inline-flex;align-items:center;min-height:44px;color:#0f766e}
ul{margin:20px 0 0;padding:0;list-style:none;display:grid;gap:2px}
</style></head><body><main><p>PEPMAKE · 404</p><h1>${title}</h1>
<p>${description}</p><a href="${destination}">${link}</a><ul>${links}</ul></main></body></html>`;
    return new Response(request.method === 'HEAD' ? null : html, {
        status: 404,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
            'X-Frame-Options': 'DENY',
            'X-Content-Type-Options': 'nosniff',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'public, max-age=0, must-revalidate',
        },
    });
}
