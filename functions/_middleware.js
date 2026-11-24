/**
 * Cloudflare Pages Functions middleware.
 * Handles CORS preflight and attaches security headers to all API responses.
 * Resolves ALLOWED_ORIGIN from env → D1 site_config on first request.
 */
import { getConfig } from './_utils/site-config.js';
import { PRERENDER_ROUTES } from './_utils/prerender-routes.js';

// Search engines / social scrapers / AI crawlers that don't execute JS.
const CRAWLER_UA = /(googlebot|bingbot|duckduckbot|baiduspider|yandex|petalbot|ia_archiver|applebot|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|perplexitybot|claudebot|anthropic|gptbot|chatgpt|oai|openai|bytespider|ccbot|amazonbot|semrushbot|ahrefsbot|dotbot|archive\.org_bot|sogou|exabot|mj12bot|seznamBot|microsoft preview|bingpreview)/i;

let _origin = null;

async function getOrigin(env) {
    if (!_origin) {
        _origin = env?.ALLOWED_ORIGIN || await getConfig(env, 'ALLOWED_ORIGIN') || 'https://pepmake.com';
    }
    return _origin;
}

export async function onRequestOptions(context) {
    const origin = await getOrigin(context.env);
    return new Response(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Max-Age': '86400',
        },
    });
}

/**
 * Attach security headers to all API responses.
 */
export async function onRequest(context) {
    const url = new URL(context.request.url);

    // Serve prerendered HTML snapshots at their original URLs (no redirects).
    // Direct access to the /prerender/ tree is blocked to prevent duplicate indexing.
    if (url.pathname.startsWith('/prerender/')) {
        return new Response('Not Found', {
            status: 404,
            headers: { 'X-Content-Type-Options': 'nosniff' },
        });
    }

    // Real 404 for unknown top-level routes (prevents soft-404 crawl-budget waste
    // and accidental indexing of empty SPA shells). Known structural routes
    // (/products/<slug>, /blog/<slug>, /category/<slug>, /es/*, assets, /api still pass).
    const KNOWN_TOP = ['about','blog','bossx','category','checkout','contact','custom','faq','feedback','partner','partner-signup','privacy','products','quality','shipping','signup','terms','admin','affiliate'];
    // Any top-level segment that carries at least one prerender route is a real page.
    // Derived from the route table so a new static page (e.g. /after-sales) is not
    // 404'd by the middleware just because nobody updated this list by hand.
    const segments = (r) => r.replace(/^\//, '').split('/');
    for (const r of PRERENDER_ROUTES) {
        const parts = segments(r);
        const top = parts[0] === 'es' ? parts[1] : parts[0];
        if (top) KNOWN_TOP.push(top);
    }
    const ASSET_PREFIX = ['/assets/','/images/','/fonts/','/r2/','/research/','/chejian/','/prerender/'];
    const STATIC_FILES = ['/robots.txt','/sitemap.xml','/llms.txt','/favicon.svg','/favicon.ico','/index.html','/297eaa4c76b3442980a4d0740b132c61.txt','/price.pdf','/pepdoc.pdf','/wholesale.pdf'];
    if (!url.pathname.startsWith('/api/')) {
        const seg = url.pathname.replace(/^\//, '').split('/');
        let known = seg[0];
        if (known === 'es') known = seg[1] || '';
        const isAsset = ASSET_PREFIX.some(p => url.pathname.startsWith(p)) || STATIC_FILES.includes(url.pathname) || url.pathname.endsWith('.pdf');
        if (!isAsset && known && !KNOWN_TOP.includes(known)) {
            return new Response('Not Found', {
                status: 404,
                headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
            });
        }
    }

    const routeKey = url.pathname === '/' ? '/' : url.pathname.replace(/^\//, '').replace(/\/$/, '');
    const userAgent = context.request.headers.get('User-Agent') || '';
    // Serve prerendered snapshots only to non-JS crawlers. Browsers keep the
    // regular SPA so React mounts cleanly (no double-render flash / CLS).
    if (PRERENDER_ROUTES.has(routeKey) && CRAWLER_UA.test(userAgent) && context.env.ASSETS) {
        try {
            const assetPath = routeKey === '/' ? '/prerender/index.html' : `/prerender/${routeKey}.html`;
            const asset = await context.env.ASSETS.fetch(new Request(`https://${url.host}${assetPath}`));
            if (asset.ok) {
                return new Response(asset.body, {
                    status: 200,
                    headers: {
                        'Content-Type': 'text/html; charset=utf-8',
                        'X-Content-Type-Options': 'nosniff',
                        'X-Frame-Options': 'DENY',
                        'Referrer-Policy': 'strict-origin-when-cross-origin',
                        'Cache-Control': 'public, max-age=0, must-revalidate',
                    },
                });
            }
        } catch (err) {
            console.error('[PRERENDER] asset fetch failed:', err.message);
        }
    }

    const response = await context.next();

    // Only add security headers to API routes
    if (url.pathname.startsWith('/api/')) {
        const headers = new Headers(response.headers);
        const origin = await getOrigin(context.env);

        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'DENY');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        headers.set('X-XSS-Protection', '0');

        const csp = [
            "default-src 'none'",
            "frame-ancestors 'none'",
        ];
        headers.set('Content-Security-Policy', csp.join('; '));

        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    }

    return response;
}
