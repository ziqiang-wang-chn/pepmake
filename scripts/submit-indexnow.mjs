#!/usr/bin/env node
/**
 * Submit all sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver, etc.).
 *
 * Usage:
 *   node scripts/submit-indexnow.mjs [--base https://pepmake.com]
 *
 * Protocol: https://www.indexnow.org/documentation
 * Step 1 key: generated once and committed at public/<key>.txt
 * Step 2 key file: served from the site root, must contain the bare key
 * Step 3 submit: POST JSON { host, key, keyLocation, urlList }
 * Step 4 verify: check received URLs in Bing Webmaster Tools (manual)
 */

const SITE_HOST = process.env.INDEXNOW_HOST || 'pepmake.com';
const BASE = process.env.INDEXNOW_BASE || 'https://pepmake.com';
const KEY = process.env.INDEXNOW_KEY || '297eaa4c76b3442980a4d0740b132c61';
const KEY_LOCATION = `${BASE}/${KEY}.txt`;
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/indexnow';

const REASONS = {
    200: 'URL submitted successfully',
    202: 'URL received, pending validation',
    400: 'Bad request — invalid format',
    403: 'Forbidden — key not valid (missing file, key mismatch)',
    422: 'Unprocessable Entity — URLs do not belong to host or key schema mismatch',
    429: 'Too Many Requests',
};

async function loadUrls() {
    const res = await fetch(`${BASE}/sitemap.xml`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`sitemap.xml returned ${res.status}`);
    const xml = await res.text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

async function main() {
    const urlList = await loadUrls();
    if (!urlList.length) throw new Error('No URLs found in sitemap.xml');

    const body = { host: SITE_HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
    const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Accept': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
    });

    console.log(`Submitted ${urlList.length} URLs to IndexNow (host ${SITE_HOST}).`);
    console.log(`HTTP ${response.status} — ${REASONS[response.status] || response.statusText}`);
    if (!response.ok) {
        const text = await response.text().catch(() => '');
        if (text) console.log(text.slice(0, 500));
        process.exit(response.status === 429 ? 2 : 1);
    }
}

main().catch((error) => {
    console.error('IndexNow submission failed:', error.message);
    process.exit(1);
});
