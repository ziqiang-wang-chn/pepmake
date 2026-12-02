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
import { isRenderedHtml } from './_utils/rendered-html.js';
import { LOCALE_PREFIX_PATTERN } from '../src/config/locales.js';
import categoryMeta from '../content/category-meta.json' with { type: 'json' };
import { catalogById } from '../src/data/catalogProducts.js';

const legacyCatalogSkus = {
    adipotide: 'AP5',
    'aod-9604': '5AD',
    'cagrilintide-plus-semaglutide-blend': 'CS5',
    'cjc-1295-plus-ipamorelin-blend': 'CP10',
    'cjc-1295-with-dac': 'CD2',
    epithalon: 'ET10',
    'glow-blend': 'BBG70',
    'klow-blend': 'KLOW80',
    'retatrutide-plus-cagrilintide-blend': 'RC10',
    semaglutide: 'SM5',
    'semax-plus-selank-blend': 'XS20',
    'tesamorelin-plus-ipamorelin-blend': 'TIP10',
};


let _origin = null;

// Document-level policy for HTML rendered by this function. Mirrors the
// static policy in public/_headers, because Cloudflare Pages `_headers` only
// applies to static files: middleware-built documents would otherwise ship
// without CSP at all.
const DOC_CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://*.googletagmanager.com https://*.doubleclick.net https://*.googleadservices.com https://*.google.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "connect-src 'self' https://api.oxapay.com https://api.resend.com https://static.cloudflareinsights.com https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.doubleclick.net https://*.g.doubleclick.net https://*.googleadservices.com https://*.google.com",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://api.oxapay.com https://oxapay.com https://maps.google.com https://www.google.com https://*.googletagmanager.com https://*.doubleclick.net",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
].join('; ');
const DOC_PERMISSIONS = 'camera=(), microphone=(), geolocation=(), payment=()';

function applyDocumentHeaders(headers) {
    headers.set('Content-Security-Policy', DOC_CSP);
    headers.set('Permissions-Policy', DOC_PERMISSIONS);
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Resource-Policy', 'same-site');
    return headers;
}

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

    // The storefront used to be localized. Permanently send retired locale
    // prefixes to the equivalent English path (language content is removed).
    if (LOCALE_PREFIX_PATTERN.test(url.pathname)) {
        const englishPath = url.pathname.replace(LOCALE_PREFIX_PATTERN, '') || '/';
        return new Response(null, {
            status: ['GET', 'HEAD'].includes(context.request.method) ? 301 : 308,
            headers: {
                Location: `https://${url.host}${englishPath}${url.search}`,
                'Cache-Control': 'public, max-age=86400',
            },
        });
    }

    // There is no standalone cart page (the cart is a drawer). This redirect lives
    // here, not only in public/_redirects, because _redirects is evaluated after
    // Functions middleware — which used to 404 /cart before the redirect ran.
    if (url.pathname === '/cart' || url.pathname === '/cart/') {
        return new Response(null, {
            status: 301,
            headers: {
                Location: `https://${url.host}/products${url.search}`,
                'Cache-Control': 'public, max-age=86400',
            },
        });
    }

    // #5: /signup is the canonical registration URL (in the sitemap and in the
    // page's own canonical tag). The two legacy aliases must not answer 200
    // with the same page — send them to /signup permanently, same reason as
    // /cart above: _redirects runs after this middleware.
    if (url.pathname === '/partner-signup' || url.pathname === '/partner-signup/'
        || url.pathname === '/partner/signup' || url.pathname === '/partner/signup/') {
        return new Response(null, {
            status: 301,
            headers: {
                Location: `https://${url.host}/signup${url.search}`,
                'Cache-Control': 'public, max-age=86400',
            },
        });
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
    // Blog article slugs are case-sensitive data (D1 stores them exactly as
    // authored), so only the /blog prefix is normalized here. A duplicate with a
    // different slug casing is 301'd by the article lookup once it resolves.
    const CRAWLABLE_ROOT = /^\/(?:products|category|about|after-sales|contact|custom|faq|feedback|partner|partner-signup|privacy|quality|quote|shipping|terms)(?:\/|$)/i;
    if (url.pathname !== '/') {
        const trimmed = url.pathname.replace(/\/+$/, '');
        let normalized = null;
        if (/^\/blog(?:\/|$)/i.test(trimmed)) {
            normalized = '/blog' + trimmed.slice(5);
        } else if (CRAWLABLE_ROOT.test(trimmed)) {
            normalized = trimmed.toLowerCase();
        }
        if (normalized && normalized !== url.pathname && normalized.length > 0) {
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
    const KNOWN_TOP = ['about','bj','blog','blogadm','bossx','category','checkout','contact','custom','faq','feedback','partner','partner-signup','privacy','products','quality','quote','shipping','signup','terms','admin','affiliate'];
    // Any top-level segment that carries at least one prerender route is a real page.
    // Derived from the route table so a new static page (e.g. /after-sales) is not
    // 404'd by the middleware just because nobody updated this list by hand.
    const segments = (r) => r.replace(/^\//, '').split('/');
    for (const r of PRERENDER_ROUTES) {
        const parts = segments(r);
        const top = parts[0];
        if (top) KNOWN_TOP.push(top);
    }
    const ASSET_PREFIX = ['/assets/','/images/','/fonts/','/r2/','/research/','/chejian/','/prerender/'];
    const STATIC_FILES = ['/robots.txt','/sitemap.xml','/llms.txt','/favicon.svg','/favicon.ico','/index.html','/297eaa4c76b3442980a4d0740b132c61.txt','/price.pdf','/pepdoc.pdf','/wholesale.pdf',
        // PWA / icon / security metadata served from public/ at the site root.
        '/apple-touch-icon.png','/favicon-32.png','/icon-192.png','/icon-512.png','/site.webmanifest','/.well-known/security.txt'];
    if (!url.pathname.startsWith('/api/')) {
        const seg = url.pathname.replace(/^\//, '').split('/');
        let known = seg[0];
        // .pdf used to be exempted wholesale, which let any unknown /foo.pdf fall
        // through to the SPA shell. Real PDFs live in STATIC_FILES or under an
        // ASSET_PREFIX directory, so an unknown top-level name now 404s.
        const isAsset = ASSET_PREFIX.some(p => url.pathname.startsWith(p)) || STATIC_FILES.includes(url.pathname);
        if (!isAsset && known && !KNOWN_TOP.includes(known)) {
            return notFoundPage(context.request);
        }
    }

    // #7: the KNOWN_TOP check above only looks at the first segment, so
    // /about/anything, /quote/anything, /products/a/b etc. used to pass it and
    // fall through to the SPA shell (200 + homepage) — a soft 404. Static pages
    // have no sub-routes, and detail pages have exactly one slug segment, so
    // anything outside the shapes below is a real 404 here, before the shell
    // is ever served. Exceptions that must keep passing:
    //   /partner/wholesale[/<action>] — a Pages Function (portal + PDFs);
    //   /partner/price, /partner/pepdoc, /partner/catalog — _redirects 302s
    //   that run after this middleware, so they must not 404 here either;
    //   /blogadm/preview — the article editor preview;
    //   /api/*, assets and the static files above.
    if (!url.pathname.startsWith('/api/')) {
        const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
        const isStaticFile = ASSET_PREFIX.some(p => url.pathname.startsWith(p))
            || STATIC_FILES.includes(url.pathname);
        const ALLOWED_PAGE = /^(?:\/(?:about|after-sales|bj|blog|blogadm(?:\/preview)?|bossx|checkout|contact|custom|faq|feedback|partner|privacy|products|quality|quote|shipping|signup|terms)\/?|\/(?:products|category)\/[a-z0-9_-]+\/?|\/blog\/[A-Za-z0-9_-]+\/?|\/partner\/(?:wholesale(?:\/.*)?|price|pepdoc|catalog)\/?)$/;
        if (!isStaticFile && cleanPath !== '/' && !ALLOWED_PAGE.test(cleanPath)
            && !PRERENDER_ROUTES.has(cleanPath.replace(/^\//, ''))) {
            return notFoundPage(context.request);
        }
    }

    const routeKey = url.pathname === '/' ? '/' : url.pathname.replace(/^\//, '').replace(/\/$/, '');
    // Fast path: a prerendered route is a fully static HTML file. Serving it straight
    // from assets skips the D1 article lookup that used to run on every request
    // (300-600ms of dead latency for pages that can never change between builds).
    const staticRoute = PRERENDER_ROUTES.has(routeKey);
    const isBlogAdmin = /^\/blogadm(?:\/preview)?\/?$/.test(url.pathname);
    if (url.pathname === '/sitemap.xml' && context.env.DB) {
        const base = await context.next();
        try {
            const sitemap = await articleSitemap(context, base.clone());
            if (!sitemap.ok || context.request.method === 'HEAD') return sitemap;
            const { results } = await context.env.DB.prepare('SELECT name, category FROM products').all();
            const paths = new Set(results.flatMap(({ name, category }) => [
                '/products/' + slugifyProductName(cleanProductName(name)),
                ...(Object.hasOwn(categoryMeta.en, category) ? ['/category/' + category] : []),
            ]));
            const entries = [...paths].sort().map(path =>
                `  <url><loc>https://pepmake.com${path}</loc></url>`
            ).join('\n');
            const xml = (await sitemap.text())
                .replace(/<url>\s*<loc>https:\/\/pepmake\.com\/(?:products|category)\/[^<]+<\/loc>[\s\S]*?<\/url>/g, '')
                .replace('</urlset>', entries + '\n</urlset>');
            return new Response(xml, { headers: sitemap.headers });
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
    // API payload, so a short s-maxage keeps a price edit from serving stale
    // numbers for long: 60s caps the mismatch window a repricing can create.
    const SNAPSHOT_TTL = 60;
    const edgeCache = (typeof caches !== 'undefined' && caches.default) ? caches.default : null;
    // A usable snapshot is a fully rendered document: a non-empty <title> plus the
    // prerender marker that scripts/prerender.cjs stamps on the head nodes. Anything
    // else (the bare SPA shell, a truncated write) must never be served under a real
    // URL nor cached there — that is how /category/* once answered 200 with a 3.6 KB
    // page that had no title, no H1 and no content.
    const SNAPSHOT_CACHE_VERSION = 8;
    const looksLikeSnapshot = html => html.includes('data-pepmake-snapshot') && isRenderedHtml(html);

    const serveLivePage = async () => {
        const page = await context.next();
        if (routeKey !== 'products' || !page.ok || !page.headers.get('Content-Type')?.includes('text/html')) {
            return page;
        }

        // The SPA shell needs catalog metadata when a prerendered snapshot is unavailable.
        return new HTMLRewriter()
            .on('head title, head meta[name="description"]', { element(node) { node.remove(); } })
            .on('head', {
                element(node) {
                    node.append(`
                        <title data-pepmake-fallback>Research Peptide Catalog | PEPMAKE</title>
                        <meta data-pepmake-fallback name="description" content="Compare research peptides, blends and laboratory supplies by catalog code, pack size and box price.">
                        <meta data-pepmake-fallback property="og:title" content="Research Peptide Catalog | PEPMAKE">
                        <meta data-pepmake-fallback property="og:description" content="Compare research peptides, blends and laboratory supplies by catalog code, pack size and box price.">
                        <meta data-pepmake-fallback property="og:image" content="https://pepmake.com/r2/images/hero_pepmake_lab_kit.webp">
                        <meta data-pepmake-fallback property="og:url" content="https://pepmake.com/products">
                    `, { html: true });
                },
            })
            .transform(page);
    };

    const servePage = async (allowSnapshot = true) => {
        // Serve prerendered snapshots to every client: browsers get instant first
        // paint from the static HTML, then React mounts over it. The snapshot embeds
        // a guard that hides #root until the age-gate decision renders, preventing
        // flash / CLS.
        if (allowSnapshot && !bypassSnapshot && PRERENDER_ROUTES.has(routeKey) && context.env.ASSETS) {
            const assetPath = routeKey === '/' ? '/prerender/index.html' : `/prerender/${routeKey}.html`;
            const assetUrl = `https://${url.host}${assetPath}`;
            // v= keeps entries written before this validation out of the read path.
            const cacheKey = new Request(`${assetUrl}?build=${PRERENDER_BUILD}&v=${SNAPSHOT_CACHE_VERSION}`, { method: 'GET' });

            if (edgeCache && context.request.method === 'GET') {
                try {
                    const hit = await edgeCache.match(cacheKey);
                    if (hit) {
                        const cachedHtml = await hit.text();
                        if (looksLikeSnapshot(cachedHtml)) {
                            // Re-apply browser-side policy: the cached copy is stored with a
                            // long TTL so the Cache API keeps it, but browsers must revalidate.
                            const headers = new Headers(hit.headers);
                            headers.set('Cache-Control', `public, max-age=0, s-maxage=${SNAPSHOT_TTL}, stale-while-revalidate=86400`);
                            headers.set('X-PM-Cache', 'HIT');
                            applyDocumentHeaders(headers);
                            return new Response(cachedHtml, { status: 200, headers });
                        }
                        console.error(`[PRERENDER] cached snapshot for ${routeKey} is not a rendered page; evicting`);
                        void edgeCache.delete(cacheKey).catch(() => {});
                    }
                } catch { /* cache read is best-effort */ }
            }

            try {
                const asset = await context.env.ASSETS.fetch(new Request(assetUrl));
                if (asset.ok) {
                    const html = await asset.text();
                    if (!looksLikeSnapshot(html)) {
                        console.error(`[PRERENDER] snapshot for ${routeKey} is not a rendered page; serving the live shell`);
                        return serveLivePage();
                    }
                    const documentHeaders = applyDocumentHeaders(new Headers({
                        'Content-Type': 'text/html; charset=utf-8',
                        'X-Content-Type-Options': 'nosniff',
                        'X-Frame-Options': 'DENY',
                        'Referrer-Policy': 'strict-origin-when-cross-origin',
                        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
                        'Cache-Control': `public, max-age=0, s-maxage=${SNAPSHOT_TTL}, stale-while-revalidate=86400`,
                        'X-PM-Cache': edgeCache ? 'MISS' : 'OFF',
                    }));
                    const snapshot = new Response(html, {
                        status: 200,
                        headers: documentHeaders,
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

        return serveLivePage();
    };

    // Static routes need no database round-trip: serve the snapshot immediately.
    if (staticRoute && !bypassSnapshot && !isBlogAdmin && !/^\/(?:blog|products)\//.test(url.pathname)) {
        return await servePage();
    }

    // A live product can exist before its first snapshot has been generated.
    const productDetail = url.pathname.match(/^\/products\/([a-z0-9-]+)$/);
    if (productDetail && context.env.DB) {
        const key = productDetail[1];
        try {
            const { results } = await context.env.DB.prepare('SELECT id, name FROM products').all();
            const product = results.find(({ id, name }) => {
                const cleanName = cleanProductName(name);
                return String(id).toLowerCase() === key || cleanName.toLowerCase() === key ||
                    slugifyProductName(cleanName) === key;
            });
            if (product) {
                const page = await servePage(staticRoute);
                const catalog = catalogById.get(product.id);
                if (!catalog || !page.ok || context.request.method === 'HEAD') return page;
                const escape = value => value.replace(/[&<>"']/g, char => ({
                    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
                })[char]);
                return new HTMLRewriter()
                    .on('head title, head meta[name="description"]', { element(node) { node.remove(); } })
                    .on('head', {
                        element(node) {
                            node.append(`<title>${escape(catalog.seoTitle)}</title><meta name="description" content="${escape(catalog.metaDescription)}">`, { html: true });
                        },
                    })
                    .transform(page);
            }
            const sku = Object.hasOwn(legacyCatalogSkus, key) && legacyCatalogSkus[key];
            const replacement = sku && results.find(({ id }) => id === `catalog-${sku}`);
            if (replacement) {
                url.pathname = '/products/' + slugifyProductName(cleanProductName(replacement.name));
                return Response.redirect(url.toString(), 301);
            }
            return notFoundPage(context.request);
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
            // A failed lookup cannot establish that an article is missing.
            if (!PRERENDER_ROUTES.has(routeKey)) {
                return new Response('Service Unavailable', {
                    status: 503,
                    headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
                });
            }
            return fallbackPage || servePage();
        }
    }
    // Strict 404 for invented detail slugs. Without this, /products/<anything>
    // or /blog/<anything> falls through to the SPA shell, which answers 200 with
    // an empty <title> — an infinite soft-404 space crawlers can index.
    const detail = url.pathname.match(/^\/(products|category|blog)\/([^/]+)$/);
    if (detail?.[1] === 'category' && Object.hasOwn(categoryMeta.en, detail[2])) return servePage();
    if (detail && !PRERENDER_ROUTES.has(routeKey)) {
        return notFoundPage(context.request, detail[1] === 'blog');
    }

    const response = await servePage();

    // An unmatched /api/* path must not fall through to the SPA shell: a 200
    // HTML answer reads as success to integrations and hides real 404s.
    if (url.pathname.startsWith('/api/')) {
        const type = response.headers.get('Content-Type') || '';
        if (type.includes('text/html')) {
            return new Response(JSON.stringify({ success: false, error: 'Not found' }), {
                status: 404,
                headers: {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'X-Content-Type-Options': 'nosniff',
                },
            });
        }
    }

    // Private surfaces are blocked in robots.txt, but that is advisory only.
    // Keep a header-level noindex so a robots.txt edit cannot expose them.
    if (routeKey === 'bj' || /^\/(?:blogadm(?:\/preview)?|admin|bossx)(?:\/.*)?\/?$/.test(url.pathname)) {
        const headers = new Headers(response.headers);
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(response.body, { status: response.status, headers });
    }

    // Only add security headers to API routes
    if (url.pathname.startsWith('/api/')) {
        const headers = new Headers(response.headers);
        const origin = await getOrigin(context.env);

        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'DENY');
        // Preserve an endpoint-specific policy (the WhatsApp redirect needs
        // no-referrer so the number never travels in a Referer header).
        if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        // The WhatsApp redirect must never leak the agent number through Referer.
        if (url.pathname === '/api/whatsapp') headers.set('Referrer-Policy', 'no-referrer');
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
    const ASSET_LIKE_KEYED = /^\/r2\/[^\s]+$/i;
    // Any asset-shaped path, plus every /r2/ key (objects are never extension-less
    // pages), must not answer 200 with the SPA shell.
    if ((ASSET_LIKE.test(url.pathname) || ASSET_LIKE_KEYED.test(url.pathname))
        && response.status === 200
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
