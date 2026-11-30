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
// Canonical origin for sitemap URLs. Preview deployments render the same
// pages under another host, but the sitemap itself always names this origin.
const CANONICAL_ORIGIN = 'https://pepmake.com';
// Which sitemap the route list came from: 'live' (fetched) or 'local' (fallback).
let sitemapSource = 'local';
// Parsed live-sitemap entries, kept for the local write-back in (B).
let liveSitemapEntries = null;

function pathnameOf(loc) {
    const path = new URL(loc).pathname;
    return path === '/' ? '/' : path.replace(/\/+$/, '');
}

function parseSitemapEntries(xml) {
    const entries = [];
    for (const block of xml.split('<url>').slice(1)) {
        const loc = block.match(/<loc>([^<]+)<\/loc>/);
        if (!loc) continue;
        const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/);
        entries.push({ loc: loc[1].trim(), lastmod: lastmod ? lastmod[1].trim() : null });
    }
    return entries;
}

function addRoutes(entries) {
    for (const { loc } of entries) {
        const route = pathnameOf(loc) === '/' ? '/' : pathnameOf(loc).replace(/^\//, '');
        if (!ROUTES.includes(route)) ROUTES.push(route);
    }
}

// (A) The live sitemap is the merged truth: the static repo file plus the
// D1 articles that are published and indexable. Reading it here is what lets
// a newly published article enter the next snapshot run; the repo file alone
// only knows about articles someone copied into it by hand.
async function fetchLiveSitemap(baseUrl) {
    const sitemapUrl = `${baseUrl}/sitemap.xml`;
    const res = await fetch(sitemapUrl, {
        signal: AbortSignal.timeout(15000),
        headers: { 'User-Agent': 'pepmake-prerender' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${sitemapUrl}`);
    const xml = await res.text();
    if (!/<urlset[\s>]/.test(xml) || !/<loc>/.test(xml)) {
        throw new Error(`${sitemapUrl} did not return a sitemap XML document`);
    }
    const entries = parseSitemapEntries(xml);
    if (entries.length < 50) {
        throw new Error(`live sitemap has only ${entries.length} URLs (expected at least 50)`);
    }
    // A preview deployment's sitemap still names the canonical production
    // origin, so both origins are allowed here. The pathnames are what we
    // take; the pages themselves are always visited under baseUrl.
    const allowedOrigins = new Set([new URL(CANONICAL_ORIGIN).origin, new URL(baseUrl).origin]);
    for (const { loc } of entries) {
        let origin;
        try { origin = new URL(loc).origin; } catch { throw new Error(`unparseable <loc> ${loc}`); }
        if (!allowedOrigins.has(origin)) throw new Error(`<loc> origin not allowed: ${loc}`);
    }
    const paths = new Set(entries.map(({ loc }) => pathnameOf(loc)));
    for (const core of ['/', '/products', '/blog']) {
        if (!paths.has(core)) throw new Error(`live sitemap is missing core entry ${core}`);
    }
    return entries;
}

async function collectRoutes(baseUrl) {
    try {
        const entries = await fetchLiveSitemap(baseUrl);
        liveSitemapEntries = entries;
        sitemapSource = 'live';
        console.log(`[PRERENDER] Using live sitemap from ${baseUrl}/sitemap.xml (${entries.length} URLs).`);
        addRoutes(entries);
    } catch (error) {
        // Fall back to the repo file so a sitemap outage does not block a deploy —
        // but say so plainly: this run cannot confirm new articles were included.
        console.warn(`[PRERENDER] Live sitemap unavailable (${error.message}); falling back to local public/sitemap.xml — new articles cannot be confirmed included in this run.`);
        const xml = fs.readFileSync('public/sitemap.xml', 'utf8');
        addRoutes(parseSitemapEntries(xml));
        sitemapSource = 'local';
    }
}

// D1 timestamps arrive as "2026-11-26 01:39:06"; a sitemap lastmod must be a
// plain date. Anything missing, malformed or in the future is dropped rather
// than written out — Google ignores a lastmod it cannot trust.
function normalizeLastmod(value) {
    if (!value) return null;
    const date = value.trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    if (date > new Date().toISOString().slice(0, 10)) return null;
    return date;
}

// (B) Write the validated live sitemap back to the repo file so the repo stops
// drifting from production. The candidate is checked first and only replaces
// the file via a temp file; a failed check leaves public/sitemap.xml untouched.
// This only ever runs after a live fetch on the production base URL — never on
// fallback, never from a preview deployment — and it only affects the NEXT
// build: the sitemap already shipped in dist/ is not touched by this run.
function syncLocalSitemap(baseUrl) {
    if (sitemapSource !== 'live' || !liveSitemapEntries) return;
    if (new URL(baseUrl).origin !== new URL(CANONICAL_ORIGIN).origin) {
        console.log('[PRERENDER] Preview base URL — skipping local sitemap write-back.');
        return;
    }
    const seen = new Set();
    const urls = [];
    for (const { loc, lastmod } of liveSitemapEntries) {
        const canonical = `${CANONICAL_ORIGIN}${pathnameOf(loc)}`;
        if (seen.has(canonical)) continue;
        seen.add(canonical);
        urls.push({ loc: canonical, lastmod: normalizeLastmod(lastmod) });
    }
    const paths = new Set(urls.map(({ loc }) => pathnameOf(loc)));
    for (const core of ['/', '/products', '/quote', '/blog']) {
        if (!paths.has(core)) {
            console.warn(`[PRERENDER] Write-back skipped: candidate sitemap is missing core entry ${core}.`);
            return;
        }
    }
    if (urls.length < 100 || urls.length > 2000) {
        console.warn(`[PRERENDER] Write-back skipped: candidate sitemap has ${urls.length} URLs (expected 100–2000).`);
        return;
    }
    // No static-route loss: a non-blog URL present in the local file must
    // survive the sync, otherwise a local change that has not deployed yet
    // would be silently deleted.
    let localEntries = [];
    try { localEntries = parseSitemapEntries(fs.readFileSync('public/sitemap.xml', 'utf8')); } catch {}
    const missing = localEntries
        .filter(({ loc }) => !pathnameOf(loc).startsWith('/blog') && !paths.has(pathnameOf(loc)))
        .map(({ loc }) => loc);
    if (missing.length) {
        console.warn(`[PRERENDER] Write-back skipped: ${missing.length} non-blog URL(s) in the local sitemap are not in the live sitemap: ${missing.join(', ')}`);
        return;
    }
    const body = urls.map(({ loc, lastmod }) =>
        `\n  <url>\n    <loc>${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n  </url>`).join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
    const tmp = 'public/sitemap.xml.tmp';
    fs.writeFileSync(tmp, xml);
    fs.renameSync(tmp, 'public/sitemap.xml');
    console.log(`[PRERENDER] Local sitemap synced from live sitemap (${urls.length} URLs). Commit public/sitemap.xml to keep the repo in sync.`);
}

// Warm up the just-deployed site before rendering. The opening routes of a
// run used to hit a cold Worker + cold edge cache: the bundle and the
// /api/products + /api/articles calls were slow, so the first routes failed
// while later ones succeeded. A failed warm-up never aborts the run — the
// render waits and retries below are the real safety net.
async function warmUp(baseUrl) {
    for (const target of [`${baseUrl}/`, `${baseUrl}/api/products`, `${baseUrl}/api/articles?locale=en`]) {
        try {
            const res = await fetch(target, {
                signal: AbortSignal.timeout(20000),
                headers: { 'User-Agent': 'pepmake-prerender-warmup' },
            });
            await res.body?.cancel();
            console.log(`[PRERENDER] Warm-up ${target}: HTTP ${res.status}`);
        } catch (error) {
            console.warn(`[PRERENDER] Warm-up ${target} failed (${error.message}); continuing anyway.`);
        }
    }
}

// (C) Route list from the previous run, for the new-snapshot diff. Read before
// this run overwrites the file; the deploy cache holds the last deployed copy.
function readPreviousRoutes() {
    for (const file of ['functions/_utils/prerender-routes.js', '.deploy-cache/prerender-routes.js']) {
        try {
            const src = fs.readFileSync(file, 'utf8');
            const block = src.match(/PRERENDER_ROUTES = new Set\(\[([\s\S]*?)\]\)/);
            if (!block) continue;
            return new Set([...block[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => JSON.parse(`"${m[1]}"`)));
        } catch {}
    }
    return new Set();
}

function htmlFilePath(route) {
    // Keep the .html extension: extensionless names collide when a route is
    // both a page (/products) and a parent directory (/products/x).
    return path.join(outDir, 'prerender', route === '/' ? 'index.html' : `${route}.html`);
}

async function main() {
    const { isRenderedHtml } = await import('../functions/_utils/rendered-html.js');
    const baseUrl = (process.env.PRERENDER_BASE_URL || 'https://pepmake.com').replace(/\/+$/, '');
    const previousRoutes = readPreviousRoutes();
    await collectRoutes(baseUrl);
    syncLocalSitemap(baseUrl);
    // Dry run: collect + validate + sync the route list without launching a
    // browser. Used to verify the sitemap flow (live fetch, fallback, write-back)
    // without rendering 130+ pages.
    if (process.env.PRERENDER_DRY_RUN === '1') {
        console.log(`[PRERENDER] Dry run: ${ROUTES.length} routes collected from ${sitemapSource} sitemap; exiting before rendering.`);
        return;
    }
    await warmUp(baseUrl);
    const concurrency = Number(process.env.PRERENDER_CONCURRENCY || 2);
    if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
        throw new Error('PRERENDER_CONCURRENCY must be a positive integer.');
    }
    const pageCount = Math.min(concurrency, ROUTES.length);
    console.log(`Prerendering ${ROUTES.length} routes with ${pageCount} parallel pages...`);

    const delayMs = Number(process.env.PRERENDER_DELAY_MS || 1500);
    const channel = process.env.PRERENDER_CHROME_CHANNEL || 'chrome';
    // Chrome follows the Windows system proxy by default. A dead local proxy
    // (common when Clash/V2Ray is stopped) yields ERR_CONNECTION_CLOSED for every
    // page, so use a direct connection unless explicitly asked to keep the proxy.
    const useProxy = process.env.PRERENDER_USE_PROXY === '1';
    // Local verification against a reduced dataset: detail URLs that the local
    // catalogue does not know (404) are reported and skipped instead of aborting.
    const skipUnavailable = process.env.PRERENDER_SKIP_UNAVAILABLE === '1';
    const DETAIL_ROUTE = /^(?:products|category)\/[^/]+$/;

    const browser = await chromium.launch({
        headless: true,
        channel,
        args: useProxy ? [] : ['--no-proxy-server'],
    });
    // Ask the live Worker to skip its existing snapshots so this run captures the
    // bundle that was just deployed rather than the one being replaced. Only
    // document requests need this header; sending it to third-party analytics
    // requests makes their CORS preflight fail.
    const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        locale: 'en-US',
    });
    const baseOrigin = new URL(baseUrl).origin;
    await context.route(`${baseOrigin}/**`, route => {
        if (route.request().resourceType() !== 'document') return route.continue();
        return route.continue({
            headers: { ...route.request().headers(), 'x-prerender-fresh': '1' },
        });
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
        let stage = 'page load';
        try {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
            if (!response?.ok()) {
                if (skipUnavailable && DETAIL_ROUTE.test(route) && response?.status() === 404) {
                    skipped.push(route);
                    console.warn(`[PRERENDER] ${route}: HTTP 404 on this dataset — snapshot skipped`);
                    return true;
                }
                throw new Error(`HTTP ${response?.status() || 'unavailable'}`);
            }
            // The shell already has a non-empty <title>, so a title wait alone
            // passes on the unmounted shell. Wait for React to actually mount
            // first: the boot-shell placeholder must be gone and #root must
            // have rendered children. Without this, a slow bundle (cold
            // deploy) gets captured as the bare shell — exactly what happened
            // to /, /about and /after-sales in the 2026-11-30 deploy, where
            // the captured title was still the shell's
            // "PepMake | Research Peptides & Laboratory Supplies".
            stage = 'react mount';
            await page.waitForFunction(() => {
                const root = document.getElementById('root');
                return root && root.children.length > 0 && !root.querySelector('.boot-shell');
            }, null, { timeout: 30000 });
            // Every route is now English; wait for React to set <html lang="en">.
            stage = 'English page language';
            const expectedLang = 'en';
            await page.waitForFunction(
                lang => document.documentElement.lang === lang,
                expectedLang,
                { timeout: 30000 },
            );
            // Helmet sets the title after the route component mounts. Waiting for
            // it prevents snapshots (shipping, faq, privacy, …) from shipping with
            // an empty <title> and no social/SEO metadata.
            stage = 'page title';
            await page.waitForFunction(() => document.title.trim().length > 0, null, { timeout: 30000 });
            stage = 'page content';
            if (route === 'quote') {
                stage = 'quote guide';
                await page.locator('#q-guide-title').waitFor({ timeout: 30000 });
            } else if (/^blog\/[^/]+$/.test(route)) {
                await page.waitForFunction(() => Boolean(window.__PEPMAKE_ARTICLE__?.content), null, { timeout: 30000 });
            } else if (/^blog$/.test(route)) {
                await page.locator('.blog-article-card, .blog-empty').first().waitFor({ timeout: 30000 });
            } else if (/^products$/.test(route) || /^category\/[^/]+$/.test(route)) {
                try {
                    await page.locator('.product-card').first().waitFor({ timeout: 30000 });
                } catch (error) {
                    // An empty category is a valid page: keep its "no products" state
                    // instead of dropping the snapshot and letting the SPA shell answer.
                    if (route.startsWith('category/') &&
                        await page.locator('.catalog-empty-search').count()) {
                        // Continue with the empty-state snapshot.
                    } else if (skipUnavailable && route.startsWith('category/')) {
                        skipped.push(route);
                        console.warn(`[PRERENDER] ${route}: no products on this dataset — snapshot skipped`);
                        return true;
                    } else {
                        throw error;
                    }
                }
            } else if (/^products\/[^/]+$/.test(route)) {
                // A sitemap entry can outlive the product it points at (dataset drift
                // between the published catalogue and the sitemap). Such a URL renders
                // a "Product unavailable" page: report and skip it instead of failing
                // the whole run.
                try {
                    await page.locator('.detail-product-title').first().waitFor({ timeout: 30000 });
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
                stage = 'product report status';
                await page.locator('#batch-documentation:is([data-reports-state="ready"], [data-reports-state="empty"], [data-reports-state="error"])')
                    .waitFor({ timeout: 8000 });
                if (await page.locator('#batch-documentation').getAttribute('data-reports-state') === 'error') {
                    console.warn(`[PRERENDER] ${route}: COA request failed; using available report information`);
                }
            }
            stage = 'snapshot capture';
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
                // These controls receive their event handlers when React replaces the snapshot.
                for (const control of copy.querySelectorAll('#root button, #root input, #root select, #root textarea')) {
                    control.disabled = true;
                }
                return '<!DOCTYPE html>\n' + copy.outerHTML;
            });
            // Pre-paint guard for browser visitors: hide #root until the React age
            // gate decides, so verified users see the snapshot instantly and
            // unverified users never see content before the gate (even while the
            // JS bundle is still downloading).
            const gateGuard = "<script>try{if(localStorage.getItem('pepmake_age_verified')!=='1'){document.documentElement.setAttribute('data-age-gate','')}}catch(e){document.documentElement.setAttribute('data-age-gate','')}</script><style>html[data-age-gate] #root{visibility:hidden}</style>";
            const finalHtml = html.replace(/<head([^>]*)>/i, '<head$1>' + gateGuard);
            if (!isRenderedHtml(finalHtml)) throw new Error('Snapshot is missing a rendered heading or title, or contains the storefront shell');
            const file = htmlFilePath(route);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, finalHtml);
            done++;
            produced.push(route);
            console.log(`[${done}/${ROUTES.length}] ${route} (${(finalHtml.length / 1024).toFixed(0)} KB)`);
            return true;
        } catch (err) {
            const metadata = await page.evaluate(() => ({
                lang: document.documentElement.lang,
                title: document.title,
            })).catch(() => null);
            const observed = metadata ? ` (lang=${JSON.stringify(metadata.lang)}, title=${JSON.stringify(metadata.title)})` : '';
            console.error(`[PRERENDER] ${route} [${stage}]: ${err.message}${observed}`);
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
                    if (attempt === 1) failed.push(route);
                }
            }
        }));
        // Cold-start retry: routes that failed while the site was still
        // warming up get one more attempt after everything else has
        // rendered, instead of failing the run on a transient slow load.
        if (failed.length) {
            const retryRoutes = [...new Set(failed)];
            failed.length = 0;
            console.log(`[PRERENDER] Retrying ${retryRoutes.length} failed route(s) once more: ${retryRoutes.join(', ')}`);
            let retryNext = 0;
            await Promise.all(pages.map(async page => {
                while (retryNext < retryRoutes.length) {
                    const route = retryRoutes[retryNext++];
                    if (!await renderRoute(page, route)) failed.push(route);
                }
            }));
        }
    } finally {
        await browser.close();
    }

    if (failed.length) {
        // One dead URL must not throw away 249 good snapshots. Only an empty run
        // is fatal; the deploy script also refuses to ship zero snapshots.
        console.warn(`[PRERENDER] ${new Set(failed).size} of ${ROUTES.length} snapshots failed and were left out: ${[...new Set(failed)].join(', ')}`);
        if (!produced.length) throw new Error('No snapshots were produced.');
    }

    // Remove snapshots that this run did not produce (retired locales, old
    // article slugs). Without this, deleted routes keep shipping stale HTML.
    // Routes that FAILED to render keep their previous snapshot, though: a
    // transient failure (cold deploy, slow API) must not delete the homepage
    // snapshot and then fail the deploy probe — a stale snapshot beats the
    // bare shell, and the next run refreshes it.
    const prerenderDir = path.join(outDir, 'prerender');
    const keep = new Set([...produced, ...failed].map(htmlFilePath));
    const listHtml = dir => {
        if (!fs.existsSync(dir)) return [];
        return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
            const full = path.join(dir, entry.name);
            return entry.isDirectory() ? listHtml(full) : (entry.name.endsWith('.html') ? [full] : []);
        });
    };
    for (const file of listHtml(prerenderDir)) {
        if (!keep.has(file)) {
            fs.rmSync(file);
            console.log(`[PRERENDER] removed stale snapshot ${path.relative(outDir, file)}`);
        }
    }
    const keptStale = [...new Set(failed)].filter(route => fs.existsSync(htmlFilePath(route)));
    if (keptStale.length) {
        console.warn(`[PRERENDER] Kept previous snapshot for ${keptStale.length} failed route(s): ${keptStale.join(', ')} — re-run to refresh them.`);
    }

    // Generate the route list consumed by functions/_middleware.js. Include the
    // snapshot bytes, not just the shell, so a snapshot-only change (title/meta)
    // gets a new edge-cache key instead of serving the previous HTML for 10 min.
    // Registered routes are the freshly produced ones plus failed routes whose
    // previous snapshot was kept above — a route with no file on disk must not
    // be registered, or the middleware would serve a missing asset as a snapshot.
    const registered = [...new Set([...produced, ...failed])].filter(route => fs.existsSync(htmlFilePath(route)));
    const buildHash = createHash('sha256').update(fs.readFileSync(path.join(outDir, 'index.html')));
    for (const route of registered) {
        buildHash.update(route);
        buildHash.update(fs.readFileSync(htmlFilePath(route)));
    }
    const buildKey = buildHash.digest('hex').slice(0, 16);
    const routesSource = `// Auto-generated by scripts/prerender.cjs — do not edit manually.\n` +
        `export const PRERENDER_BUILD = ${JSON.stringify(buildKey)};\n` +
        `export const PRERENDER_ROUTES = new Set([\n` +
        registered.map(r => `    ${JSON.stringify(r)}`).join(',\n') +
        `\n]);\n`;
    fs.writeFileSync('functions/_utils/prerender-routes.js', routesSource);

    // (C) New-snapshot diff: what this run actually produced that the previous
    // run did not have. Articles that were in the sitemap but failed to render
    // get their own line — they have no snapshot despite being discoverable.
    if (previousRoutes.size > 0) {
        const added = [...new Set(produced)].filter(route => !previousRoutes.has(route));
        if (added.length) {
            console.log(`[PRERENDER] New snapshots in this run (${added.length}): ${added.join(', ')}`);
        } else {
            console.log('[PRERENDER] No new snapshots in this run.');
        }
    } else {
        console.log('[PRERENDER] No previous route list found; skipping new-snapshot diff.');
    }
    const failedArticles = [...new Set(failed)].filter(route => route.startsWith('blog/'));
    if (failedArticles.length) {
        console.warn(`[PRERENDER] Articles found in the sitemap but failed to render (${failedArticles.length}): ${failedArticles.join(', ')} — these have no snapshot; see the errors above.`);
    }

    if (skipped.length) {
        console.warn(`Skipped ${skipped.length} route(s) with no live page: ${skipped.join(', ')}`);
    }
    console.log(`Done: ${done} snapshots, ${registered.length} routes registered.`);
}

main().catch(err => { console.error(err); process.exit(1); });
