#!/usr/bin/env node
/**
 * Full COA link regression check against production.
 * Verifies: manifest records, report assets, product-detail reverse links,
 * filtered API associations, and excluded private reports are absent.
 */
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'https://pepmake.com';
const OUT = path.join(process.cwd(), 'reports', 'coa-link-verification-2026-11-30.json');

const EXCLUDED = {
    labReportIds: ['2608280625', '2608280626', '2608280627', '2608280628', '2608280629', '2608280630', '2607020350', '2608280632'],
    filenames: ['NJ1000.pdf', 'CU100.pdf', 'RT40-0627.pdf', 'RT40-0628.pdf', 'RT40-0629.pdf', 'CU50.pdf', 'TSM10.pdf', 'TA10.pdf'],
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function checkUrl(relativeOrAbsolute, { method = 'HEAD' } = {}) {
    const url = relativeOrAbsolute.startsWith('http') ? relativeOrAbsolute : new URL(relativeOrAbsolute, BASE).href;
    let lastError;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            let res = await fetch(url, { method, redirect: 'follow', headers: { 'User-Agent': 'pepmake-coa-check' } });
            if (res.status === 405 && method === 'HEAD') {
                res = await fetch(url, { method: 'GET', redirect: 'follow', headers: { 'User-Agent': 'pepmake-coa-check' } });
            }
            const contentType = res.headers.get('content-type') || '';
            const contentLength = Number(res.headers.get('content-length') || 0);
            if (res.body) await res.body.cancel().catch(() => {});
            return { url, status: res.status, ok: res.ok, contentType, contentLength, attempts: attempt + 1 };
        } catch (error) {
            lastError = error;
            await sleep(600);
        }
    }
    return { url, status: 0, ok: false, error: lastError?.message || 'fetch failed', attempts: 3 };
}

async function main() {
    const manifestRes = await fetch(`${BASE}/api/coa-manifest`, { headers: { 'User-Agent': 'pepmake-coa-check' } });
    const manifest = await manifestRes.json();
    const coas = Array.isArray(manifest.coas) ? manifest.coas : [];
    const productsRes = await fetch(`${BASE}/api/products`, { headers: { 'User-Agent': 'pepmake-coa-check' } });
    const productsData = await productsRes.json();
    const productMap = new Map((productsData.products || []).map(product => [product.id, product]));

    const assetChecks = [];
    for (const coa of coas) {
        const check = await checkUrl(coa.url);
        assetChecks.push({ id: coa.id, productId: coa.productId, title: coa.title, url: coa.url, ...check });
        await sleep(30);
    }

    const productIds = [...new Set(coas.filter(c => c.productId && c.catalogLinked !== false && c.verified !== false).map(c => c.productId))];
    const productChecks = [];
    for (const productId of productIds) {
        const product = productMap.get(productId);
        const slug = product?.slug;
        const [slugPageRes, idPageRes, filteredRes] = await Promise.all([
            slug ? checkUrl(`/products/${encodeURIComponent(slug)}`) : Promise.resolve({ status: 0, ok: false, error: 'product slug missing' }),
            checkUrl(`/products/${encodeURIComponent(productId)}`),
            fetch(`${BASE}/api/coa-manifest?product=${encodeURIComponent(productId)}`, { headers: { 'User-Agent': 'pepmake-coa-check' } }).then(r => r.json()),
        ]);
        const expected = coas.filter(c => c.productId === productId).length;
        productChecks.push({
            productId,
            slug,
            slugPage: slugPageRes,
            idPage: idPageRes,
            filteredCount: filteredRes.coas?.length || 0,
            expected,
            filteredApiOk: filteredRes.success === true && (filteredRes.coas?.length || 0) === expected,
        });
        await sleep(30);
    }

    const excludedText = JSON.stringify(coas);
    const excludedMatches = {
        labReportIds: EXCLUDED.labReportIds.filter(id => excludedText.includes(id)),
        filenames: EXCLUDED.filenames.filter(name => excludedText.includes(name)),
    };

    const excludedDirectChecks = [];
    for (const name of EXCLUDED.filenames) {
        excludedDirectChecks.push({ file: name, ...await checkUrl(`/r2/coa/freedom/${encodeURIComponent(name)}`) });
    }

    const oldPercentAssets = await Promise.all([
        '/r2/coa/webp/BB20-98%.webp',
        '/r2/coa/webp/CP10-98%.webp',
    ].map(async url => ({ url, ...await checkUrl(url) })));

    const legacyApi = await checkUrl('/api/coa-list', { method: 'GET' });

    const failures = {
        assets: assetChecks.filter(c => !c.ok),
        productPages: productChecks.filter(c => !c.slugPage.ok || !c.idPage.ok || !c.filteredApiOk),
        excludedLeaks: excludedMatches.labReportIds.length || excludedMatches.filenames.length ? excludedMatches : [],
        excludedDirect: excludedDirectChecks.filter(c => c.ok),
        oldPercentAssets: oldPercentAssets.filter(c => c.ok),
    };

    const report = {
        checkedAt: new Date().toISOString(),
        base: BASE,
        manifest: { success: manifest.success, source: manifest.source, count: manifest.count, records: coas.length },
        totals: { assets: assetChecks.length, productIds: productChecks.length },
        assetChecks,
        productChecks,
        excludedMatches,
        excludedDirectChecks,
        oldPercentAssets,
        legacyApi,
        failures,
    };

    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(report, null, 2));

    console.log(`Manifest: ${manifest.count} records (source=${manifest.source})`);
    console.log(`Assets checked: ${assetChecks.length}; failures: ${failures.assets.length}`);
    console.log(`Product pages checked: ${productChecks.length}; failures: ${failures.productPages.length}`);
    console.log(`Excluded report leaks: ${failures.excludedLeaks.length ? 'YES' : 'none'}`);
    console.log(`Excluded direct assets still public: ${failures.excludedDirect.length}`);
    console.log(`Old percent assets still public: ${failures.oldPercentAssets.length}`);
    console.log(`Legacy /api/coa-list: ${legacyApi.status}`);
    console.log(`Report written: ${OUT}`);

    if (failures.assets.length || failures.productPages.length || failures.excludedLeaks.length || failures.excludedDirect.length || failures.oldPercentAssets.length) {
        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
