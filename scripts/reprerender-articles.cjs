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
    'blog/how-to-choose-research-peptide-supplier'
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

    let done = 0;
    for (const route of ROUTES) {
        const url = `${baseUrl}/${route === '/' ? '' : route}`;
        try {
            let html = null;
            for (let attempt = 1; attempt <= 3 && !html; attempt++) {
                await page.goto(url, { waitUntil: 'load', timeout: 90000 });
                await page.waitForTimeout(delayMs);
                const ready = await page.evaluate((isList) => {
                    if (isList) {
                        return document.querySelectorAll('a[href^="/blog/"]').length > 0;
                    }
                    const body = document.querySelector('article.markdown-article-body');
                    return !!(body && body.textContent && body.textContent.trim().length > 150);
                }, route === 'blog');
                if (ready) {
                    html = await page.evaluate(() => '<!DOCTYPE html>\n' + document.documentElement.outerHTML);
                } else {
                    console.log(`[RETRY ${attempt}] ${route} - article body not ready`);
                }
            }
            if (!html) throw new Error('article body never rendered after 3 attempts');
            const file = htmlFilePath(route);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, html);
            done++;
            console.log(`[${done}/${ROUTES.length}] ${route} (${(html.length / 1024).toFixed(0)} KB)`);
        } catch (err) {
            console.error(`[FAIL] ${route}: ${err.message}`);
        }
    }
    await browser.close();
    console.log(`Done: ${done}/${ROUTES.length} article snapshots refreshed.`);
}

main().catch(err => { console.error(err); process.exit(1); });
