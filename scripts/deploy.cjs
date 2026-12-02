#!/usr/bin/env node
/**
 * One-command production deploy (cross-platform):
 *   1. vite build                       -> build new code into dist/
 *   2. wrangler pages deploy dist        -> push CODE to production
 *   3. WAIT until production serves it   -> poll live site until the new build's
 *                                           bundle hash (index-<hash>.js) is live
 *                                          (so snapshots are rendered from the NEW code)
 *   4. prerender against the LIVE site   -> regenerate crawler snapshots (new code + live data)
 *   5. wrangler pages deploy dist        -> push those snapshots (bundles are content-hashed
 *                                           and identical -> Cloudflare dedupes, only /prerender changes)
 *
 * Requires locally: a browser (Playwright chrome), `wrangler` auth, and that
 * PRERENDER_BASE_URL (default https://pepmake.com) is reachable.
 * Aborts if the build never goes live or prerender produces no snapshots.
 *
 * Env overrides: PRERENDER_BASE_URL (default https://pepmake.com), DEPLOY_BRANCH (default master).
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE = process.env.PRERENDER_BASE_URL || 'https://pepmake.com';
const BRANCH = process.env.DEPLOY_BRANCH || 'master';
const waitMs = () => 3000;
const maxTries = 100; // ~5 min — Cloudflare Pages propagation can exceed 2.5 min

function run(cmd, args, env = {}) {
    console.log(`\n▶ ${cmd} ${args.join(' ')}`);
    const res = spawnSync(cmd, args, {
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: { ...process.env, ...env },
    });
    if (res.status !== 0) {
        console.error(`\n✗ Step failed: ${cmd} ${args.join(' ')} (exit ${res.status ?? 'signal'}).`);
        process.exit(res.status || 1);
    }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function fetchWithRetry(url, init = {}, tries = 3) {
    let lastError;
    for (let i = 0; i < tries; i++) {
        try {
            return await fetch(url, init);
        } catch (error) {
            lastError = error;
            if (i < tries - 1) await sleep(1000);
        }
    }
    throw lastError;
}

function deploy() { run('npx', ['wrangler', 'pages', 'deploy', 'dist', '--branch', BRANCH]); }

async function waitForLive(hash) {
    // Probe the hashed bundle itself, not the HTML at "/": the root URL is served
    // from a prerendered snapshot of the PREVIOUS build, so its script tag keeps
    // pointing at the old hash until the snapshot deploy at the end of this script.
    console.log(`\n⏳ Waiting for ${BASE} to serve build index-${hash}.js ...`);
    const assetUrl = `${BASE}/assets/index-${hash}.js`;
    for (let i = 0; i < maxTries; i++) {
        try {
            const asset = await fetch(assetUrl, { headers: { 'User-Agent': 'pepmake-deploy-check' } });
            const assetOk = asset.ok;
            await asset.body?.cancel();
            if (assetOk) {
                // The bundle alone only proves the static asset shipped. The prerender
                // step below relies on the Worker honouring x-prerender-fresh, so also
                // require the fresh shell (new functions + new index.html) to be live.
                const fresh = await fetch(`${BASE}/?__fresh=${Date.now()}`, {
                    headers: { 'User-Agent': 'pepmake-deploy-check', 'x-prerender-fresh': '1' },
                });
                const html = fresh.ok ? await fresh.text() : '';
                if (html.includes(`/assets/index-${hash}.js`)) {
                    console.log(`✓ New build and fresh shell are live on ${BASE} (after ${i * (waitMs() / 1000).toFixed(0)}s).`);
                    return true;
                }
            }
        } catch (e) { /* transient network error — keep polling */ }
        await sleep(waitMs());
    }
    console.error(`\n✗ Timed out waiting for the new build to go live on ${BASE}.`);
    return false;
}

const CACHE_DIR = path.join(__dirname, '..', '.deploy-cache');
const CACHE_SNAPSHOTS = path.join(CACHE_DIR, 'prerender');
const CACHE_ROUTES = path.join(CACHE_DIR, 'prerender-routes.js');

function copyDir(from, to) {
    fs.mkdirSync(to, { recursive: true });
    fs.cpSync(from, to, { recursive: true });
}

/**
 * The deploy is two-phase: code first, snapshots second (snapshots must be rendered
 * from the code that is already live). That leaves a window where the deployed asset
 * set has no /prerender files, and the middleware then falls back to the bare SPA
 * shell — every route loses its title, H1, body copy and structured data until the
 * second deploy lands, and if prerender fails it stays that way.
 *
 * Carrying the previous snapshots forward closes that window: the code deploy always
 * ships a complete, if slightly stale, snapshot set.
 */
function carryOverPreviousSnapshots(distDir, freshShell) {
    const target = path.join(distDir, 'prerender');
    if (fs.existsSync(CACHE_SNAPSHOTS)) {
        fs.rmSync(target, { recursive: true, force: true });
        copyDir(CACHE_SNAPSHOTS, target);
        // Vite deletes the previous hashed chunks. Keep the snapshot's content
        // and metadata, but load the current build's entry, styles and preloads.
        const bundleTags = /<script\b(?=[^>]*\bsrc=["']\/assets\/)[^>]*>\s*<\/script>|<link\b(?=[^>]*\bhref=["']\/assets\/)(?=[^>]*\brel=["'](?:stylesheet|modulepreload)["'])[^>]*>/gi;
        const currentTags = (freshShell.match(bundleTags) || []).join('\n');
        for (const relative of fs.readdirSync(target, { recursive: true })) {
            if (!relative.endsWith('.html')) continue;
            const file = path.join(target, relative);
            const html = fs.readFileSync(file, 'utf8');
            fs.writeFileSync(file, html.replace(bundleTags, '').replace(/<\/head>/i, () => currentTags + '\n</head>'));
        }
        const count = fs.readdirSync(target).filter(f => f.endsWith('.html')).length;
        console.log(`↺ Carried ${count} previous snapshots into dist/prerender (prevents a shell-only deploy).`);
    }
    const routesFile = path.join(__dirname, '..', 'functions', '_utils', 'prerender-routes.js');
    if (fs.existsSync(CACHE_ROUTES) && !fs.existsSync(routesFile)) {
        fs.copyFileSync(CACHE_ROUTES, routesFile);
        console.log('↺ Restored functions/_utils/prerender-routes.js from the deploy cache.');
    }
}

function cacheSnapshots(distDir) {
    const source = path.join(distDir, 'prerender');
    if (!fs.existsSync(source)) return;
    fs.rmSync(CACHE_SNAPSHOTS, { recursive: true, force: true });
    copyDir(source, CACHE_SNAPSHOTS);
    const routesFile = path.join(__dirname, '..', 'functions', '_utils', 'prerender-routes.js');
    if (fs.existsSync(routesFile)) fs.copyFileSync(routesFile, CACHE_ROUTES);
}

async function main() {
    const { isRenderedHtml } = await import('../functions/_utils/rendered-html.js');
    // 0. Content gate: every product page must have complete, consistent content
    run('node', ['scripts/validate-import-catalog.mjs']);

    // 1. Build
    run('npx', ['vite', 'build']);

    // Grab the new bundle hash (a marker of THIS build) from the built index.html.
    const idx = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
    const m = idx.match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/);
    const hash = m ? m[1] : null;
    if (!hash) { console.error('✗ Could not find build asset hash in dist/index.html.'); process.exit(1); }

    // 1b. Never ship an asset set without snapshots.
    carryOverPreviousSnapshots(path.join(__dirname, '..', 'dist'), idx);
    const snapshotDir = path.join(__dirname, '..', 'dist', 'prerender');
    let preDeployCount = 0;
    try { preDeployCount = fs.readdirSync(snapshotDir).filter(f => f.endsWith('.html')).length; } catch (e) { preDeployCount = 0; }
    if (!preDeployCount && process.env.ALLOW_EMPTY_PRERENDER !== '1') {
        console.error('\n✗ dist/prerender has no snapshots. Deploying now would delete the live snapshots');
        console.error('  and leave every route serving the bare SPA shell until prerender succeeds.');
        console.error('  Run `npm run prerender` first, or set ALLOW_EMPTY_PRERENDER=1 for a bootstrap deploy.');
        process.exit(1);
    }

    // 2. Deploy code
    deploy();

    // 3. Wait until production actually serves this build
    if (!(await waitForLive(hash))) process.exit(1);

    // 4. Prerender against the LIVE site (now running the new code)
    run('node', ['scripts/prerender.cjs'], { PRERENDER_BASE_URL: BASE });

    // Fail-fast: no snapshots -> don't ship a bundle that empties the site for crawlers.
    // Count recursively: most snapshots live in subdirectories (blog/, products/,
    // category/), so a top-level readdirSync reported 12 when 128 were produced.
    const dir = path.join(__dirname, '..', 'dist', 'prerender');
    let count = 0;
    try { count = fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html')).length; } catch {}
    if (!count) {
        console.error('\n✗ No prerendered snapshots produced. Aborting the snapshot deploy.');
        console.error('  Check that ' + BASE + ' is reachable and Chrome/Playwright is installed locally.');
        process.exit(1);
    }
    console.log(`\n✓ ${count} prerendered snapshots ready.`);

    // 5. Deploy snapshots (bundles identical -> deduped; only /prerender updates)
    const probes = ['/', '/products/retatrutide', '/about', '/quote', '/blog'];
    for (const route of probes) {
        const file = path.join(snapshotDir, route === '/' ? 'index.html' : route.slice(1) + '.html');
        if (!fs.existsSync(file) || !isRenderedHtml(fs.readFileSync(file, 'utf8'))) {
            throw new Error(`Missing or invalid snapshot for ${route}`);
        }
    }
    deploy();

    // 6. Check the deployed document, including the quote guide.
    let shells = 0;
    for (const route of probes) {
        const url = BASE + route;
        try {
            const res = await fetchWithRetry(url, { headers: { 'User-Agent': 'pepmake-deploy-check', 'Cache-Control': 'no-cache' } });
            const html = await res.text();
            const rendered = res.ok && isRenderedHtml(html)
                && (route !== '/quote' || html.includes('id="q-guide-title"'));
            if (!rendered) shells++;
            if (!rendered) console.log(`✗ ${route} — ${html.length} bytes (rendered=${rendered})`);
            console.log(`${rendered ? '✓' : '✗'} ${route} — ${html.length} bytes${rendered ? '' : ' (SPA shell: snapshot missing)'}`);
        } catch (error) {
            shells++;
            console.log(`✗ ${route} — probe failed: ${error.message}`);
        }
    }
    if (shells) {
        console.error('\n✗ Production is serving SPA shells for ' + shells + ' of ' + probes.length + ' probed routes.');
        console.error('  Snapshots did not land. Re-run the prerender + snapshot deploy before announcing.');
        process.exit(1);
    }

    cacheSnapshots(path.join(__dirname, '..', 'dist'));
    console.log(`\n✅ Deployed. Live at https://pepmake.com`);
}

main().catch(e => { console.error('\n✗ Deploy failed:', e.message); process.exit(1); });
