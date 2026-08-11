/**
 * Re-prerender only the blog article routes (fast content-update utility).
 * Usage: node scripts/reprerender-articles.cjs
 * Env: PRERENDER_BASE_URL, PRERENDER_DELAY_MS, PRERENDER_CHROME_CHANNEL
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROUTES = [
    'blog',
    'blog/peptide-reconstitution-handling-protocol',
    'blog/what-is-bpc-157',
    'blog/how-to-store-peptides',
    'blog/peptide-coa-guide',
    'blog/bpc-157-vs-tb-500',
    'blog/custom-peptide-synthesis-guide',
    'blog/glp-1-research-peptides-buyers-guide',
    'blog/what-are-peptides',
    'blog/ghk-cu-copper-peptide-skin-research',
    'blog/nad-plus-longevity-research',
    'blog/how-to-choose-research-peptide-supplier',
    'blog/mots-c-research-peptide',
    'blog/epitalon-research-peptide',
    'blog/semaglutide-research-peptide',
    'blog/tb-500-research-peptide',
    'blog/tirzepatide-research-peptide',
    'blog/retatrutide-research-peptide',
    'blog/hplc-vs-mass-spectrometry-peptide-purity',
    'blog/white-label-peptide-guide',
    'blog/peptide-supplier-red-flags',
    'blog/peptide-skincare-ingredients-guide',
    'blog/lab-beginner-peptide-mistakes',
    'blog/cjc-1295-research-peptide',
    'blog/ipamorelin-research-peptide',
    'blog/sermorelin-research-peptide',
    'blog/aod-9604-research-peptide',
    'blog/selank-research-peptide',
    'blog/semax-research-peptide',
    'blog/glutathione-research-peptide',
    'blog/oxytocin-research-peptide',
    'blog/melanotan-ii-research-peptide',
    'blog/pt-141-research-peptide',
    'blog/thymosin-alpha-1-research-peptide',
    'blog/kisspeptin-10-research-peptide',
    'blog/dsip-research-peptide'
];

const PRODUCT_ROUTES = [
    'products/bpc-157',
    'products/tb-500',
    'products/ghk-cu',
    'products/semaglutide',
    'products/tirzepatide',
    'products/retatrutide',
    'products/mots-c',
    'products/epitalon',
    'products/bacteriostatic-water',
    'products/ahk-cu',
    'products/bpc-157-plus-tb-500-blend',
    'products/nad-plus',
    'products/glow-blend'
];

function htmlFilePath(route) {
    return path.join('dist', 'prerender', route === '/' ? 'index.html' : `${route}.html`);
}

async function main() {
    const baseUrl = (process.env.PRERENDER_BASE_URL || 'https://pepmake.com').replace(/\/+$/, '');
    const delayMs = Number(process.env.PRERENDER_DELAY_MS || 6000);
    const channel = process.env.PRERENDER_CHROME_CHANNEL || 'chrome';

    const browser = await chromium.launch({ headless: true, channel });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

    const baseTargets = process.env.REPRERENDER_PRODUCTS === '1' ? [...ROUTES, ...PRODUCT_ROUTES] : ROUTES;
    const routeFilter = (process.env.REPRERENDER_ONLY || '').split(',').map(s => s.trim()).filter(Boolean);
    const targets = routeFilter.length > 0 ? baseTargets.filter(r => routeFilter.includes(r)) : baseTargets;
    let done = 0;
    for (const route of targets) {
        const url = `${baseUrl}/${route === '/' ? '' : route}`;
        try {
            let html = null;
            for (let attempt = 1; attempt <= 5 && !html; attempt++) {
                await page.goto(url, { waitUntil: 'load', timeout: 90000 });
                await page.waitForTimeout(delayMs);
                if (attempt > 1) await page.waitForTimeout(4000);
                const ready = await page.evaluate((isList) => {
                    if (isList) {
                        return document.querySelectorAll('a[href^="/blog/"]').length > 0;
                    }
                    const body = document.querySelector('article.markdown-article-body');
                    if (body) {
                        return body.textContent.trim().length > 150;
                    }
                    return document.body.innerText.includes('Research Archive');
                }, route === 'blog');
                if (ready) {
                    html = await page.evaluate(() => '<!DOCTYPE html>\n' + document.documentElement.outerHTML);
                } else {
                    console.log(`[RETRY ${attempt}] ${route} - content not ready`);
                }
            }
            if (!html) throw new Error('content never rendered after 5 attempts');
            const file = htmlFilePath(route);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, html);
            done++;
            console.log(`[${done}/${targets.length}] ${route} (${(html.length / 1024).toFixed(0)} KB)`);
        } catch (err) {
            console.error(`[FAIL] ${route}: ${err.message}`);
        }
    }
    await browser.close();
    console.log(`Done: ${done}/${targets.length} snapshots refreshed.`);
}

main().catch(err => { console.error(err); process.exit(1); });
