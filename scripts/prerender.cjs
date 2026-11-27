/**
 * Prerender every URL in public/sitemap.xml into static HTML snapshots under
 * dist/prerender/ (extensionless filenames), and generate the route list used
 * by functions/_middleware.js to serve them at their original URLs.
 *
 * Usage (after `npm run build`):
 *   node scripts/prerender.cjs
 *
 * Environment overrides:
 *   PRERENDER_BASE_URL  - site to snapshot (default: https://pepmake.com)
 *   PRERENDER_DELAY_MS  - settle time per page (default: 1500)
 *   PRERENDER_CONCURRENCY - simultaneous pages (default: 4)
 *   PRERENDER_OUT_DIR   - build directory that receives the snapshots (default: dist)
 *   PRERENDER_CHROME_CHANNEL - playwright channel (default: chrome, uses installed Google Chrome)
 *
 * Snapshots are served to every client by functions/_middleware.js: browsers
 * and crawlers alike get fully rendered HTML at the canonical URL (no redirects).
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { createHash } = require('node:crypto');

const ROUTES = [];
const outDir = process.env.PRERENDER_OUT_DIR || 'dist';

// Locale implied by the URL prefix → value React writes to <html lang>.
const LOCALE_LANGS = { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr', de: 'de' };

function routeLocale(route) {
    const prefix = route.match(/^(es|pt|fr|de)(?:\/|$)/);
    return prefix ? prefix[1] : 'en';
}

function collectRoutes() {
    const xml = fs.readFileSync('public/sitemap.xml', 'utf8');
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
    for (const loc of locs) {
        const url = new URL(loc);
        const route = url.pathname === '/' ? '/' : url.pathname.replace(/^\//, '').replace(/\/$/, '');
        if (!ROUTES.includes(route)) ROUTES.push(route);
    }
}

function htmlFilePath(route) {
    // Keep the .html extension: extensionless names collide when a route is
    // both a page (/products) and a parent directory (/products/x).
    return path.join(outDir, 'prerender', route === '/' ? 'index.html' : `${route}.html`);
}

async function main() {
    collectRoutes();
    const concurrency = Number(process.env.PRERENDER_CONCURRENCY || 4);
    if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
        throw new Error('PRERENDER_CONCURRENCY must be a positive integer.');
    }
    const pageCount = Math.min(concurrency, ROUTES.length);
    console.log(`Prerendering ${ROUTES.length} routes with ${pageCount} parallel pages...`);

    const baseUrl = (process.env.PRERENDER_BASE_URL || 'https://pepmake.com').replace(/\/+$/, '');
    const delayMs = Number(process.env.PRERENDER_DELAY_MS || 1500);
    const channel = process.env.PRERENDER_CHROME_CHANNEL || 'chrome';
    // Local verification against a reduced dataset: detail URLs that the local
    // catalogue does not know (404) are reported and skipped instead of aborting.
    const skipUnavailable = process.env.PRERENDER_SKIP_UNAVAILABLE === '1';
    const DETAIL_ROUTE = /^(?:(?:es|pt|fr|de)\/)?(?:products|category)\/[^/]+$/;

    const browser = await chromium.launch({ headless: true, channel });
    // Ask the live Worker to skip its existing snapshots so this run captures the
    // bundle that was just deployed rather than the one being replaced.
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        extraHTTPHeaders: { 'x-prerender-fresh': '1' },
    });

    // Dismiss the client-side AgeGate before capture so crawler snapshots don't
    // bake the 21+ overlay + duplicated <h1> into the static HTML. Real users
    // still get the gate (their localStorage is fresh).
    await context.addInitScript(() => {
        window.__PEPMAKE_PRERENDER__ = true;
        try {
            localStorage.setItem('pepmake_age_verified', '1');
            localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1 }));
        } catch {}
    });

    let done = 0;
    const produced = [];
    const skipped = [];
    const failed = [];
    async function renderRoute(page, route) {
        const url = `${baseUrl}/${route === '/' ? '' : route}`;
        try {
            const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
            if (!response?.ok()) {
                if (skipUnavailable && DETAIL_ROUTE.test(route) && response?.status() === 404) {
                    skipped.push(route);
                    console.warn(`[PRERENDER] ${route}: HTTP 404 on this dataset — snapshot skipped`);
                    return true;
                }
                throw new Error(`HTTP ${response?.status() || 'unavailable'}`);
            }
            // Wait until React has applied the language implied by the URL prefix
            // (pt uses the pt-BR tag), otherwise a slow switch would bake the
            // previous locale into the snapshot.
            const expectedLang = LOCALE_LANGS[routeLocale(route)];
            await page.waitForFunction(
                lang => document.documentElement.lang === lang,
                expectedLang,
                { timeout: 15000 },
            );
            if (/^(?:(?:es|pt|fr|de)\/)?blog\/[^/]+$/.test(route)) {
                await page.waitForFunction(() => Boolean(window.__PEPMAKE_ARTICLE__?.content), null, { timeout: 15000 });
            } else if (/^(?:(?:es|pt|fr|de)\/)?blog$/.test(route)) {
                await page.locator('.blog-article-card, .blog-empty').first().waitFor({ timeout: 15000 });
            } else if (/^(?:(?:es|pt|fr|de)\/)?products$/.test(route) ||
                /^(?:(?:es|pt|fr|de)\/)?category\/[^/]+$/.test(route)) {
                try {
                    await page.locator('.product-card').first().waitFor({ timeout: 15000 });
                } catch (error) {
                    if (skipUnavailable && route.includes('/category/')) {
                        skipped.push(route);
                        console.warn(`[PRERENDER] ${route}: no products on this dataset — snapshot skipped`);
                        return true;
                    }
                    throw error;
                }
            } else if (/^products\/[^/]+$/.test(route)) {
                // A sitemap entry can outlive the product it points at (dataset drift
                // between the published catalogue and the sitemap). Such a URL renders
                // a "Product unavailable" page: report and skip it instead of failing
                // the whole run.
                try {
                    await page.locator('.detail-product-title').first().waitFor({ timeout: 15000 });
                } catch {
                    const unavailable = await page.evaluate(() => Boolean(document.querySelector('h1')) &&
                        /unavailable/i.test(document.querySelector('h1')?.textContent || ''));
                    if (unavailable) {
                        skipped.push(route);
                        console.warn(`[PRERENDER] ${route}: product no longer exists — snapshot skipped`);
                        return true;
                    }
                    throw new Error('detail title did not render');
                }
            }
            await page.waitForTimeout(delayMs);
            const html = await page.evaluate(() => {
                // Serialize a copy so the live React and analytics state stays untouched.
                const copy = document.documentElement.cloneNode(true);
                copy.querySelectorAll('script[src]').forEach(script => {
                    const src = script.getAttribute('src');
                    if (src.includes('static.cloudflareinsights.com/') || src.includes('/cdn-cgi/scripts/')) script.remove();
                });

                const metadata = new Map();
                for (const node of copy.querySelectorAll('head title, head meta[name], head meta[property], head link[rel="canonical"], head link[hreflang], head link[rel="preload"][as="image"], head script[type="application/ld+json"]')) {
                    const key = node.localName === 'meta' ? node.getAttribute('name') || node.getAttribute('property') : null;
                    if (key === 'viewport') continue;
                    let identity = key || node.getAttribute('hreflang') || node.rel || node.localName;
                    if (node.rel === 'preload') identity = node.getAttribute('href');
                    if (node.localName === 'script') identity = node.id || node.textContent;
                    metadata.get(identity)?.remove();
                    metadata.set(identity, node);
                    node.setAttribute('data-pepmake-snapshot', '');
                }
                if (window.__PEPMAKE_ARTICLE__?.content) {
                    const data = document.createElement('script');
                    data.type = 'application/json';
                    data.id = 'pepmake-article-snapshot';
                    data.textContent = JSON.stringify(window.__PEPMAKE_ARTICLE__).replace(/</g, '\\u003c');
                    copy.querySelector('body').append(data);
                }
                return '<!DOCTYPE html>\n' + copy.outerHTML;
            });
            // Pre-paint guard for browser visitors: hide #root until the React age
            // gate decides, so verified users see the snapshot instantly and
            // unverified users never see content before the gate (even while the
            // JS bundle is still downloading).
            const gateGuard = "<script>try{if(localStorage.getItem('pepmake_age_verified')!=='1'){document.documentElement.setAttribute('data-age-gate','')}}catch(e){document.documentElement.setAttribute('data-age-gate','')}</script><style>html[data-age-gate] #root{visibility:hidden}</style>";
            const finalHtml = html.replace(/<head([^>]*)>/i, '<head$1>' + gateGuard);
            const file = htmlFilePath(route);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, finalHtml);
            done++;
            produced.push(route);
            console.log(`[${done}/${ROUTES.length}] ${route} (${(finalHtml.length / 1024).toFixed(0)} KB)`);
            return true;
        } catch (err) {
            console.error(`[PRERENDER] ${route}: ${err.message}`);
            failed.push(route);
            return false;
        }
    }
    let nextRoute = 0;
    try {
        const pages = await Promise.all(Array.from({ length: pageCount }, () => context.newPage()));
        await Promise.all(pages.map(async page => {
            while (nextRoute < ROUTES.length) {
                const route = ROUTES[nextRoute++];
                for (let attempt = 0; attempt < 2; attempt++) {
                    if (await renderRoute(page, route)) break;
                }
            }
        }));
    } finally {
        await browser.close();
    }

    if (failed.length) {
        // One dead URL must not throw away 249 good snapshots. Only an empty run
        // is fatal; the deploy script also refuses to ship zero snapshots.
        console.warn(`[PRERENDER] ${new Set(failed).size} of ${ROUTES.length} snapshots failed and were left out: ${[...new Set(failed)].join(', ')}`);
        if (!produced.length) throw new Error('No snapshots were produced.');
    }

    // Generate the route list consumed by functions/_middleware.js
    const buildKey = createHash('sha256').update(fs.readFileSync(path.join(outDir, 'index.html'))).digest('hex').slice(0, 16);
    const routesSource = `// Auto-generated by scripts/prerender.cjs — do not edit manually.\n` +
        `export const PRERENDER_BUILD = ${JSON.stringify(buildKey)};\n` +
        `export const PRERENDER_ROUTES = new Set([\n` +
        produced.map(r => `    ${JSON.stringify(r)}`).join(',\n') +
        `\n]);\n`;
    fs.writeFileSync('functions/_utils/prerender-routes.js', routesSource);

    if (skipped.length) {
        console.warn(`Skipped ${skipped.length} route(s) with no live page: ${skipped.join(', ')}`);
    }
    console.log(`Done: ${done} snapshots, ${produced.length} routes registered.`);
}

main().catch(err => { console.error(err); process.exit(1); });
