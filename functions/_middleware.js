import { notFoundPage } from './_utils/not-found.js';
import { cleanProductName, slugifyProductName } from './_utils/product-slug.js';
import { articlePage, articleSitemap } from './_utils/article-pages.js';
/**
 * Cloudflare Pages Functions middleware.
 * Handles CORS preflight and attaches security headers to all API responses.
 * Resolves ALLOWED_ORIGIN from env → D1 site_config on first request.
 */
import { getConfig } from './_utils/site-config.js';
import { PRERENDER_BUILD, PRERENDER_ROUTES } from './_utils/prerender-routes.js';
import { DEFAULT_LOCALE, LOCALE_PREFIXES, isLocaleCode, localePath, stripLocale } from '../src/config/locales.js';

// `/es|pt|fr|de` without the leading slash, for regexes below.
const LOCALE_ALT = LOCALE_PREFIXES.map(prefix => prefix.slice(1)).join('|');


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
    if (url.hostname === 'www.pepmake.com') {
        url.hostname = 'pepmake.com';
        url.protocol = 'https:';
        return Response.redirect(url, ['GET', 'HEAD'].includes(context.request.method) ? 301 : 308);
    }

    // Serve prerendered HTML snapshots at their original URLs (no redirects).
    // Direct access to the /prerender/ tree is blocked to prevent duplicate indexing.
    if (url.pathname.startsWith('/prerender/')) {
        return new Response('Not Found', {
            status: 404,
            headers: { 'X-Content-Type-Options': 'nosniff' },
        });
    }

    // --- Canonical URL normalization (301) -------------------------------------
    // Only the crawlable route families are touched: assets, /r2 and /api keep
    // their exact case because object keys on R2 are case-sensitive.
    //   /products/retatrutide/  -> /products/retatrutide
    //   /Products/RETATRUTIDE   -> /products/retatrutide
    if (url.pathname !== '/' && new RegExp(`^\\/(?:${LOCALE_ALT}\\/)?(?:products|category|blog|about|after-sales|contact|custom|faq|feedback|partner|partner-signup|privacy|quality|shipping|terms)(?:\\/|$)|^\\/(?:${LOCALE_ALT})\\/*$`, 'i').test(url.pathname)) {
        const normalized = url.pathname.replace(/\/+$/, '').toLowerCase();
        if (normalized !== url.pathname && normalized.length > 0) {
            return new Response(null, {
                status: 301,
                headers: {
                    Location: `https://${url.host}${normalized}${url.search}`,
                    'Cache-Control': 'public, max-age=86400',
                },
            });
        }
    }

    // Real 404 for unknown top-level routes (prevents soft-404 crawl-budget waste
    // and accidental indexing of empty SPA shells). Known structural routes
    // (/products/<slug>, /blog/<slug>, /category/<slug>, /es/*, assets, /api still pass).
    const KNOWN_TOP = ['about','blog','blogadm','bossx','category','checkout','contact','custom','faq','feedback','partner','partner-signup','privacy','products','quality','shipping','signup','terms','admin','affiliate'];
    // Any top-level segment that carries at least one prerender route is a real page.
    // Derived from the route table so a new static page (e.g. /after-sales) is not
    // 404'd by the middleware just because nobody updated this list by hand.
    const segments = (r) => r.replace(/^\//, '').split('/');
    for (const r of PRERENDER_ROUTES) {
        const parts = segments(r);
        const top = isLocaleCode(parts[0]) ? parts[1] : parts[0];
        if (top) KNOWN_TOP.push(top);
    }
    const ASSET_PREFIX = ['/assets/','/images/','/fonts/','/r2/','/research/','/chejian/','/prerender/'];
    const STATIC_FILES = ['/robots.txt','/sitemap.xml','/llms.txt','/favicon.svg','/favicon.ico','/index.html','/297eaa4c76b3442980a4d0740b132c61.txt','/price.pdf','/pepdoc.pdf','/wholesale.pdf'];
    if (!url.pathname.startsWith('/api/')) {
        const seg = url.pathname.replace(/^\//, '').split('/');
        let known = seg[0];
        if (isLocaleCode(known)) known = seg[1] || '';
        const isAsset = ASSET_PREFIX.some(p => url.pathname.startsWith(p)) || STATIC_FILES.includes(url.pathname) || url.pathname.endsWith('.pdf');
        if (!isAsset && known && !KNOWN_TOP.includes(known)) {
            return notFoundPage(context.request);
        }
    }

    const routeKey = url.pathname === '/' ? '/' : url.pathname.replace(/^\//, '').replace(/\/$/, '');
    // Fast path: a prerendered route is a fully static HTML file. Serving it straight
    // from assets skips the D1 article lookup that used to run on every request
    // (300-600ms of dead latency for pages that can never change between builds).
    const staticRoute = PRERENDER_ROUTES.has(routeKey);
    const isBlogAdmin = /^(?:\/es)?\/blogadm(?:\/preview)?\/?$/.test(url.pathname);
    if (url.pathname === '/sitemap.xml' && context.env.DB) {
        const base = await context.next();
        try {
            return await articleSitemap(context, base);
        } catch (error) {
            console.error('[ARTICLE SITEMAP]', error);
            return base;
        }
    }
    // A prerender run must see the deployment's NEW shell, not the old snapshot it
    // is about to replace — otherwise every snapshot keeps referencing the previous
    // bundle hash. scripts/prerender.cjs sends this header on every request.
    const bypassSnapshot = context.request.headers.get('x-prerender-fresh') === '1';
    // Edge cache TTL for HTML snapshots. The shell is static, prices live in the
    // API payload, so a 10-minute s-maxage is safe and turns a ~600ms origin
    // round-trip into a ~30ms edge hit for every visitor after the first.
    const SNAPSHOT_TTL = 600;
    const edgeCache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
    const servePage = async (allowSnapshot = true) => {
        // Serve prerendered snapshots to every client: browsers get instant first
        // paint from the static HTML, then React mounts over it. The snapshot embeds
        // a guard that hides #root until the age-gate decision renders, preventing
        // flash / CLS.
        if (allowSnapshot && !bypassSnapshot && PRERENDER_ROUTES.has(routeKey) && context.env.ASSETS) {
            const assetPath = routeKey === '/' ? '/prerender/index.html' : `/prerender/${routeKey}.html`;
            const assetUrl = `https://${url.host}${assetPath}`;
            const cacheKey = new Request(`${assetUrl}?build=${PRERENDER_BUILD}`, { method: 'GET' });

            if (edgeCache && context.request.method === 'GET') {
                try {
                    const hit = await edgeCache.match(cacheKey);
                    if (hit) {
                        // Re-apply browser-side policy: the cached copy is stored with a
                        // long TTL so the Cache API keeps it, but browsers must revalidate.
                        const headers = new Headers(hit.headers);
                        headers.set('Cache-Control', `public, max-age=0, s-maxage=${SNAPSHOT_TTL}, stale-while-revalidate=86400`);
                        headers.set('X-PM-Cache', 'HIT');
                        return new Response(hit.body, { status: hit.status, headers });
                    }
                } catch { /* cache read is best-effort */ }
            }

            try {
                const asset = await context.env.ASSETS.fetch(new Request(assetUrl));
                if (asset.ok) {
                    const snapshot = new Response(asset.body, {
                        status: 200,
                        headers: {
                            'Content-Type': 'text/html; charset=utf-8',
                            'X-Content-Type-Options': 'nosniff',
                            'X-Frame-Options': 'DENY',
                            'Referrer-Policy': 'strict-origin-when-cross-origin',
                            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
                            'Cache-Control': `public, max-age=0, s-maxage=${SNAPSHOT_TTL}, stale-while-revalidate=86400`,
                            'X-PM-Cache': edgeCache ? 'MISS' : 'OFF',
                        },
                    });
                    if (edgeCache && context.waitUntil && context.request.method === 'GET'
                        && PRERENDER_ROUTES.has(routeKey)) {
                        // Store a copy with a real max-age: the Cache API honours Cache-Control
                        // on put(), so max-age=0 would be dropped immediately.
                        const toCache = snapshot.clone();
                        toCache.headers.set('Cache-Control', `public, max-age=${SNAPSHOT_TTL}`);
                        context.waitUntil(edgeCache.put(cacheKey, toCache).catch((err) => {
                            console.error('[PRERENDER] cache put failed:', err.message);
                        }));
                    }
                    return snapshot;
                }
            } catch (err) {
                console.error('[PRERENDER] asset fetch failed:', err.message);
            }
        }

        return context.next();
    };

    // Static routes need no database round-trip: serve the snapshot immediately.
    if (staticRoute && !bypassSnapshot && !isBlogAdmin && !new RegExp(`^\\/(?:${LOCALE_ALT}\\/)?blog\\/`).test(url.pathname)) {
        return await servePage();
    }

    // A live product can exist before its first snapshot has been generated.
    const productDetail = url.pathname.match(/^\/products\/([a-z0-9-]+)$/);
    if (productDetail && !staticRoute && context.env.DB) {
        const key = productDetail[1];
        try {
            const { results } = await context.env.DB.prepare('SELECT id, name FROM products').all();
            const exists = results.some(({ id, name }) => {
                const cleanName = cleanProductName(name);
                return String(id).toLowerCase() === key || cleanName.toLowerCase() === key ||
                    slugifyProductName(cleanName) === key;
            });
            return exists ? servePage(false) : notFoundPage(context.request);
        } catch (error) {
            console.error('[PRODUCT PAGE]', error);
            return new Response('Service Unavailable', { status: 503 });
        }
    }

    if (context.env.DB) {
        let fallbackPage;
        try {
            const article = await articlePage(context, url, async (allowSnapshot) => {
                fallbackPage = await servePage(allowSnapshot);
                return fallbackPage.clone();
            });
            if (article) {
                if (fallbackPage?.body) void fallbackPage.body.cancel().catch(() => {});
                return article;
            }
        } catch (error) {
            console.error('[ARTICLE PAGE]', error);
            // A transient D1 error must not turn an invented blog slug into a 200
            // SPA shell; only genuinely prerendered routes may fall back.
            const detailPath = url.pathname.match(/^\/(products|category|blog)\/([^/]+)$/);
            if (detailPath && !PRERENDER_ROUTES.has(routeKey)) {
                return notFoundPage(context.request, detailPath[1] === 'blog');
            }
            return fallbackPage || servePage();
        }
    }
    // Strict 404 for invented detail slugs. Without this, /products/<anything>
    // or /blog/<anything> falls through to the SPA shell, which answers 200 with
    // an empty <title> — an infinite soft-404 space crawlers can index.
    // Localized detail pages are client-rendered, so their 404 decision is skipped.
    if (!LOCALE_PREFIXES.some(prefix => url.pathname.startsWith(prefix + '/'))) {
        const detail = url.pathname.match(/^\/(products|category|blog)\/([^/]+)$/);
        if (detail && !PRERENDER_ROUTES.has(routeKey)) {
            return notFoundPage(context.request, detail[1] === 'blog');
        }
    }

    const response = await servePage();
    // Localized product detail pages still carry English editorial text; keep them
    // out of the index and point the canonical at the English page until the
    // catalog copy for that locale is translated.
    const localizedProductDetail = url.pathname.match(/^\/[^/]+\/products\/[^/]+$/);
    if (localizedProductDetail && isLocaleCode(url.pathname.split('/')[1]) && response.ok) {
        const englishPath = localePath(DEFAULT_LOCALE, stripLocale(url.pathname));
        const headers = new Headers(response.headers);
        headers.set('X-Robots-Tag', 'noindex, follow');
        headers.set('Link', `<https://${url.host}${englishPath}>; rel="canonical"`);
        return new Response(response.body, { status: response.status, headers });
    }
    if (/^(?:\/es)?\/blogadm(?:\/preview)?\/?$/.test(url.pathname)) {
        const headers = new Headers(response.headers);
        headers.set('X-Robots-Tag', 'noindex');
        return new Response(response.body, { status: response.status, headers });
    }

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

    // Never let the SPA fallback answer for a static asset path. A missing
    // .js/.css that returns index.html would be cached under the asset URL and
    // break the bundle; browsers also get HTML where they expect binary data.
    const ASSET_LIKE = /^\/(?:assets|images|fonts|r2|research|chejian)\/[^\s]+\.(?:js|mjs|css|woff2?|webp|avif|png|jpe?g|svg|ico|pdf)$/i;
    if (ASSET_LIKE.test(url.pathname) && response.status === 200
        && (response.headers.get('Content-Type') || '').includes('text/html')) {
        return new Response('Not Found', {
            status: 404,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'public, max-age=60',
                'X-Content-Type-Options': 'nosniff',
            },
        });
    }

    return response;
}
