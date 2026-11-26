export function notFoundPage(request, article = false) {
    const spanish = new URL(request.url).pathname.startsWith('/es/');
    const prefix = spanish ? '/es' : '';
    const title = spanish ? 'Página no encontrada' : 'Page not found';
    const description = spanish
        ? 'Es posible que la dirección haya cambiado.'
        : 'The address may have changed.';
    const destination = article ? '/blog' : '/';
    const link = article
        ? (spanish ? 'Volver a la biblioteca' : 'Back to the research library')
        : (spanish ? 'Volver al inicio' : 'Back to the homepage');
    const quickLinks = article
        ? [
            [prefix + '/blog', spanish ? 'Biblioteca de investigación' : 'Research library'],
            [prefix + '/products', spanish ? 'Catálogo de péptidos' : 'Peptide catalog'],
            [prefix + '/quality', spanish ? 'Certificados de análisis' : 'Certificates of analysis'],
        ]
        : [
            [prefix + '/products', spanish ? 'Catálogo de péptidos' : 'Peptide catalog'],
            [prefix + '/quality', spanish ? 'Certificados de análisis' : 'Certificates of analysis'],
            [prefix + '/faq', spanish ? 'Preguntas frecuentes' : 'FAQ'],
        ];
    const links = quickLinks
        .map(([href, text]) => `<li><a href="${href}">${text}</a></li>`)
        .join('');
    const html = `<!doctype html>
<html lang="${spanish ? 'es' : 'en'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | PEPMAKE</title>
<style>
body{margin:0;font:1rem/1.5 system-ui,sans-serif;background:#f5f7f6;color:#0f172a}
main{max-width:36rem;margin:clamp(2rem,12vh,7rem) auto;padding:1.5rem}
a{display:inline-flex;align-items:center;min-height:44px;color:#0f766e}
ul{margin:20px 0 0;padding:0;list-style:none;display:grid;gap:2px}
</style></head><body><main><p>PEPMAKE · 404</p><h1>${title}</h1>
<p>${description}</p><a href="${prefix + destination}">${link}</a><ul>${links}</ul></main></body></html>`;
    return new Response(request.method === 'HEAD' ? null : html, {
        status: 404,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
            'X-Robots-Tag': 'noindex, follow',
            'Cache-Control': 'public, max-age=0, must-revalidate',
        },
    });
}
