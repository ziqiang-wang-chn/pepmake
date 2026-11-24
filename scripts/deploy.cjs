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
const maxTries = 50; // ~2.5 min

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

function deploy() { run('npx', ['wrangler', 'pages', 'deploy', 'dist', '--branch', BRANCH]); }

async function waitForLive(hash) {
    console.log(`\n⏳ Waiting for ${BASE} to serve build index-${hash}.js ...`);
    for (let i = 0; i < maxTries; i++) {
        try {
            const res = await fetch(`${BASE}/?cb=${Date.now()}`, { headers: { 'User-Agent': 'pepmake-deploy-check' } });
            const html = await res.text();
            const m = html.match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/);
            if (m && m[1] === hash) {
                console.log(`✓ New build is live on ${BASE} (after ${i * (waitMs() / 1000).toFixed(0)}s).`);
                return true;
            }
        } catch (e) { /* transient network error — keep polling */ }
        await sleep(waitMs());
    }
    console.error(`\n✗ Timed out waiting for the new build to go live on ${BASE}.`);
    return false;
}

async function main() {
    // 0. Content gate: every product page must have complete, consistent content
    run('node', ['scripts/validate-product-details.mjs']);

    // 1. Build
    run('npx', ['vite', 'build']);

    // Grab the new bundle hash (a marker of THIS build) from the built index.html.
    const idx = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
    const m = idx.match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/);
    const hash = m ? m[1] : null;
    if (!hash) { console.error('✗ Could not find build asset hash in dist/index.html.'); process.exit(1); }

    // 2. Deploy code
    deploy();

    // 3. Wait until production actually serves this build
    if (!(await waitForLive(hash))) process.exit(1);

    // 4. Prerender against the LIVE site (now running the new code)
    run('node', ['scripts/prerender.cjs'], { PRERENDER_BASE_URL: BASE });

    // Fail-fast: no snapshots -> don't ship a bundle that empties the site for crawlers.
    const dir = path.join(__dirname, '..', 'dist', 'prerender');
    let count = 0;
    try { count = fs.readdirSync(dir).filter(f => f.endsWith('.html')).length; } catch {}
    if (!count) {
        console.error('\n✗ No prerendered snapshots produced. Aborting the snapshot deploy.');
        console.error('  Check that ' + BASE + ' is reachable and Chrome/Playwright is installed locally.');
        process.exit(1);
    }
    console.log(`\n✓ ${count} prerendered snapshots ready.`);

    // 5. Deploy snapshots (bundles identical -> deduped; only /prerender updates)
    deploy();

    console.log(`\n✅ Deployed. Live at https://pepmake.com`);
}

main().catch(e => { console.error('\n✗ Deploy failed:', e.message); process.exit(1); });
