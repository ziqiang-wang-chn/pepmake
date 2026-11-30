import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'https://pepmake.com';
const SHOT_DIR = path.join(process.cwd(), 'reports');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const BLOCK = ['googletagmanager.com', 'google-analytics.com', 'doubleclick.net', 'cloudflareinsights.com'];

const browser = await chromium.launch({ headless: true });
const report = { base: BASE, checks: {}, failures: [] };

function fail(name, detail) {
    report.failures.push({ name, detail });
}

async function newPage(ctx, route) {
    const page = await ctx.newPage();
    const errors = [];
    const failed = [];
    page.on('pageerror', err => errors.push(String(err.message)));
    page.on('response', res => {
        if (res.status() >= 400 && /\/r2\/coa\/|\/api\/coa/.test(res.url())) failed.push({ url: res.url(), status: res.status() });
    });
    await page.goto(BASE + route + '?cb=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1200);
    return { page, errors, failed };
}

async function assetStatus(page, href) {
    const res = await page.request.get(new URL(href, BASE).href, { headers: { 'User-Agent': 'pepmake-coa-ui-check' } });
    return { href, status: res.status(), ok: res.ok() };
}

{
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
    await ctx.addInitScript(() => {
        try {
            localStorage.setItem('pepmake_age_verified', '1');
            localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1 }));
        } catch {}
    });
    const { page, errors, failed } = await newPage(ctx, '/quality');

    await page.waitForSelector('.coa-item', { timeout: 15000 });
    const itemCount = await page.locator('.coa-item').count();
    report.checks.qualityItemCount = itemCount;
    if (itemCount === 0) fail('quality-no-reports', 'No COA records rendered');

    const order = await page.evaluate(() => {
        const ids = ['batch-certificates', 'production-process', 'factory-videos'];
        return Object.fromEntries(ids.map(id => [id, document.getElementById(id)?.getBoundingClientRect().top ?? null]));
    });
    report.checks.sectionOrder = order;
    if (!(order['batch-certificates'] != null && order['production-process'] != null && order['batch-certificates'] < order['production-process'])) {
        fail('coa-not-first', `COA section is not before production process: ${JSON.stringify(order)}`);
    }

    report.checks.legacyToggleCount = await page.locator('.quality-view-tabs, .coa-section-links').count();
    if (report.checks.legacyToggleCount > 0) fail('legacy-toggle-present', 'Old COA/process toggle controls are still rendered');

    const viewer = await page.locator('.coa-pdf-viewer').boundingBox();
    const stage = await page.locator('.coa-doc-stage').boundingBox();
    report.checks.viewerBox = viewer;
    report.checks.stageBox = stage;
    if (!viewer || viewer.height < 500) fail('viewer-height-bad', `Viewer height=${viewer?.height}`);
    if (!stage || stage.height < 300) fail('stage-height-bad', `Stage height=${stage?.height}`);

    const firstImage = await page.locator('.coa-doc-image').first();
    const imageInfo = await firstImage.evaluate(img => ({ src: img.getAttribute('src'), naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, complete: img.complete })).catch(() => null);
    report.checks.firstImage = imageInfo;
    if (!imageInfo || !imageInfo.naturalWidth) fail('factory-coa-image-broken', JSON.stringify(imageInfo));

    const viewerLinks = await page.locator('.coa-pdf-viewer a').evaluateAll(links => links.map(a => a.getAttribute('href')).filter(Boolean));
    report.checks.viewerAssetLinks = await Promise.all([...new Set(viewerLinks)].map(href => assetStatus(page, href)));
    for (const link of report.checks.viewerAssetLinks.filter(x => !x.ok)) fail('viewer-asset-404', link);

    const beforeSrc = imageInfo?.src;
    await page.locator('.coa-item').nth(1).click();
    await page.waitForTimeout(500);
    const afterImage = await page.locator('.coa-doc-image').first().evaluate(img => img.getAttribute('src')).catch(() => null);
    report.checks.switchReport = { beforeSrc, afterImage, changed: beforeSrc !== afterImage };
    if (beforeSrc && beforeSrc === afterImage) fail('report-switch-no-change', 'Selecting another COA did not change the viewer');

    await page.screenshot({ path: path.join(SHOT_DIR, 'quality-library-rebuilt.png'), fullPage: false });

    const productLink = await page.locator('.coa-viewer-link').first().getAttribute('href').catch(() => null);
    report.checks.productLink = productLink;
    if (productLink) {
        await Promise.all([
            page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {}),
            page.locator('.coa-viewer-link').first().click(),
        ]);
        await page.waitForSelector('h1', { timeout: 15000 });
        const h1 = await page.locator('h1').first().innerText().catch(() => null);
        report.checks.productPage = { url: page.url(), h1 };
        if (!h1) fail('product-page-missing-h1', page.url());
    }

    report.checks.qualityErrors = errors;
    report.checks.qualityFailedRequests = failed;
    if (errors.length) fail('quality-js-errors', errors);
    if (failed.length) fail('quality-failed-requests', failed);
    await ctx.close();
}

{
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
    await ctx.addInitScript(() => {
        try {
            localStorage.setItem('pepmake_age_verified', '1');
            localStorage.setItem('pepmake_cookie_consent', JSON.stringify({ necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1 }));
        } catch {}
    });
    const { page, errors, failed } = await newPage(ctx, '/products/RT');
    await page.waitForSelector('.detail-coa-report', { timeout: 15000 });
    const reportCount = await page.locator('.detail-coa-report').count();
    report.checks.pdpReportCount = reportCount;
    if (reportCount === 0) fail('pdp-no-coa', 'Retatrutide detail page has no backend COA reports');

    const pdpLinks = await page.locator('.detail-coa-report a').evaluateAll(links => links.map(a => a.getAttribute('href')).filter(Boolean));
    report.checks.pdpAssetLinks = await Promise.all([...new Set(pdpLinks)].map(href => assetStatus(page, href)));
    for (const link of report.checks.pdpAssetLinks.filter(x => !x.ok)) fail('pdp-asset-404', link);

    report.checks.pdpErrors = errors;
    report.checks.pdpFailedRequests = failed;
    if (errors.length) fail('pdp-js-errors', errors);
    if (failed.length) fail('pdp-failed-requests', failed);
    await page.screenshot({ path: path.join(SHOT_DIR, 'rt-pdp-coa-rebuilt.png'), fullPage: false });
    await ctx.close();
}

await browser.close();
const out = path.join(SHOT_DIR, 'coa-ui-verification-2026-11-30.json');
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, failures: report.failures }, null, 2));
console.log(`UI report: ${out}`);
if (report.failures.length) process.exit(1);
