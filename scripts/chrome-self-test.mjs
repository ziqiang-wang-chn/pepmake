/**
 * Real-Chrome acceptance test for the five-language storefront.
 *
 * Drives the installed Google Chrome against the local Pages dev server
 * (default http://127.0.0.1:8788) and asserts language detection, routing,
 * localized product copy, SEO metadata and article behaviour.
 *
 *   node scripts/chrome-self-test.mjs
 *   BASE_URL=http://127.0.0.1:8788 node scripts/chrome-self-test.mjs
 *
 * Screenshots land in reports/i18n-chrome/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8788').replace(/\/+$/, '');
const SHOTS = path.join(ROOT, 'reports', 'i18n-chrome');

const results = [];
function check(name, ok, detail = '') {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

function firstArticleSlug() {
    const db = new DatabaseSync(path.join(ROOT, 'data', 'pepmake-local.sqlite'));
    const row = db.prepare('SELECT slug FROM articles WHERE is_published = 1 ORDER BY id LIMIT 1').get();
    db.close();
    return row?.slug;
}

async function newPage(browser, { locale, storedLang, shot } = {}) {
    const context = await browser.newContext({
        locale,
        viewport: { width: 1440, height: 900 },
    });
    await context.addInitScript(lang => {
        try {
            localStorage.setItem('pepmake_age_verified', '1');
            localStorage.setItem('pepmake_cookie_consent', JSON.stringify({
                necessary: true, analytics: false, marketing: false, timestamp: Date.now(), version: 1,
            }));
            if (lang) localStorage.setItem('pepmake_lang', lang);
            else localStorage.removeItem('pepmake_lang');
        } catch { /* storage blocked */ }
    }, storedLang || '');
    const page = await context.newPage();
    page.__shot = shot;
    page.__context = context;
    return page;
}

const htmlLang = page => page.evaluate(() => document.documentElement.lang);
const settle = page => page.waitForFunction(() => document.querySelector('#root')?.children.length > 0, null, { timeout: 15000 });

async function capture(page, name) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false });
}

const main = async () => {
    const browser = await chromium.launch({ headless: true, channel: 'chrome' });
    const slug = firstArticleSlug();

    // ---- 1. Root auto-detection -------------------------------------------
    const detection = [
        { locale: 'es-MX', expected: '/es', lang: 'es' },
        { locale: 'pt-BR', expected: '/pt', lang: 'pt-BR' },
        { locale: 'fr-CA', expected: '/fr', lang: 'fr' },
        { locale: 'de-CH', expected: '/de', lang: 'de' },
        { locale: 'ja-JP', expected: '/', lang: 'en' },
    ];
    for (const item of detection) {
        const page = await newPage(browser, { locale: item.locale, shot: 'detect-' + item.locale });
        await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForTimeout(400);
        const pathname = new URL(page.url()).pathname;
        const lang = await htmlLang(page);
        check(`root detection ${item.locale} → ${item.expected}`, pathname === item.expected && lang === item.lang,
            `path=${pathname} lang=${lang}`);
        if (['pt-BR', 'fr-CA'].includes(item.locale)) await capture(page, 'root-' + item.locale);
        await page.close();
    }

    // ---- 2. Stored preference wins over the browser locale ----------------
    {
        const page = await newPage(browser, { locale: 'ja-JP', storedLang: 'de' });
        await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
        await settle(page);
        await page.waitForTimeout(400);
        check('stored pepmake_lang=de beats ja-JP browser locale', new URL(page.url()).pathname === '/de',
            'path=' + new URL(page.url()).pathname);
        await page.close();
    }

    // ---- 3. Localized product copy ---------------------------------------
    const descriptions = {};
    for (const locale of ['en', 'es', 'pt', 'fr', 'de']) {
        const page = await newPage(browser, locale === 'en' ? {} : { locale });
        const prefix = locale === 'en' ? '' : '/' + locale;
        await page.goto(BASE + prefix + '/products', { waitUntil: 'domcontentloaded' });
        await page.locator('.product-card').first().waitFor({ timeout: 15000 });
        descriptions[locale] = await page.locator('.product-card').first().innerText();
        const lang = await htmlLang(page);
        check(`/products (${locale}) renders cards and html lang`, descriptions[locale].length > 10 && lang === (locale === 'pt' ? 'pt-BR' : locale),
            'lang=' + lang);
        await capture(page, 'products-' + locale);
        await page.close();
    }
    check('product card copy differs between en and pt', descriptions.en !== descriptions.pt,
        'en="' + descriptions.en.split('\n')[1] + '" pt="' + descriptions.pt.split('\n')[1] + '"');
    check('product card copy differs between en and de', descriptions.en !== descriptions.de);

    // ---- 4. SEO metadata on a localized page -----------------------------
    {
        const page = await newPage(browser, { locale: 'fr-FR' });
        await page.goto(BASE + '/fr/products', { waitUntil: 'domcontentloaded' });
        await page.locator('.product-card').first().waitFor({ timeout: 15000 });
        const meta = await page.evaluate(() => ({
            canonical: document.querySelector('link[rel="canonical"]')?.href,
            alternates: [...document.querySelectorAll('link[rel="alternate"][hreflang]')]
                .map(node => node.getAttribute('hreflang') + ':' + node.getAttribute('href')),
        }));
        check('fr canonical points to the French URL', meta.canonical === 'https://pepmake.com/fr/products', meta.canonical);
        const codes = meta.alternates.map(item => item.split(':')[0]).sort();
        check('fr hreflang set covers en/es/pt/fr/de + x-default',
            ['de', 'en', 'es', 'fr', 'pt', 'x-default'].every(code => codes.includes(code)), codes.join(','));
        check('hreflang pt href uses the /pt prefix',
            meta.alternates.some(item => item.startsWith('pt:https://pepmake.com/pt/products')));
        await page.close();
    }

    // ---- 5. Non-English product detail is noindexed ----------------------
    {
        const page = await newPage(browser, { locale: 'de-DE' });
        const products = await (await fetch(BASE + '/api/products?locale=de')).json();
        const productId = products.products?.[0]?.id;
        const productSlug = products.products?.[0]?.slug || productId;
        await page.goto(BASE + '/de/products/' + productSlug, { waitUntil: 'domcontentloaded' });
        await page.locator('.detail-product-title').waitFor({ timeout: 15000 });
        const info = await page.evaluate(() => ({
            robots: document.querySelector('meta[name="robots"]')?.content,
            canonical: document.querySelector('link[rel="canonical"]')?.href,
        }));
        check('de product detail is noindex', (info.robots || '').includes('noindex'), info.robots || '(none)');
        check('de product detail canonical points to English',
            info.canonical === 'https://pepmake.com/products/' + productSlug,
            info.canonical || '(none)');
        await capture(page, 'detail-de');
        await page.close();
    }

    // ---- 6. Article pages -------------------------------------------------
    if (slug) {
        const page = await newPage(browser, {});
        await page.goto(BASE + '/blog/' + slug, { waitUntil: 'domcontentloaded' });
        await page.locator('.markdown-article-body').first().waitFor({ timeout: 20000 });
        const title = await page.title();
        check('English article page renders', title.length > 5, title);
        await page.close();

        const missing = await newPage(browser, { locale: 'es-ES' });
        const response = await missing.goto(BASE + '/es/blog/' + slug, { waitUntil: 'domcontentloaded' });
        const body = await missing.locator('body').innerText();
        check('untranslated /es/blog/<slug> is a real 404', response.status() === 404, 'status=' + response.status() + ' body=' + body.slice(0, 40));
        await missing.close();
    }

    // ---- 6b. Localized category page (snapshot + translated metadata) ----
    {
        const titles = {};
        for (const code of ['en', 'fr', 'de']) {
            const page = await newPage(browser, { locale: code === 'fr' ? 'fr-FR' : code === 'de' ? 'de-DE' : 'en-US' });
            await page.goto(BASE + (code === 'en' ? '' : '/' + code) + '/category/glp-1-research', { waitUntil: 'domcontentloaded' });
            await page.locator('.category-hero h1, h1').first().waitFor({ timeout: 15000 });
            titles[code] = {
                h1: (await page.locator('h1').first().innerText()).trim(),
                lang: await page.evaluate(() => document.documentElement.lang),
            };
            await page.close();
        }
        check('localized category heading is translated (fr ≠ en)',
            titles.fr.h1 && titles.fr.h1 !== titles.en.h1, `fr="${titles.fr.h1}"`);
        check('localized category heading is translated (de ≠ en)',
            titles.de.h1 && titles.de.h1 !== titles.en.h1, `de="${titles.de.h1}"`);
        check('localized category page carries the right html lang',
            titles.fr.lang === 'fr' && titles.de.lang === 'de', `fr=${titles.fr.lang} de=${titles.de.lang}`);
    }

    // ---- 7. Sitemap alternates -------------------------------------------
    {
        const xml = await (await fetch(BASE + '/sitemap.xml')).text();
        check('sitemap has five-language alternates', (xml.match(/hreflang="x-default"/g) || []).length > 100,
            'x-default entries: ' + (xml.match(/hreflang="x-default"/g) || []).length);
        check('sitemap contains /pt/products', xml.includes('https://pepmake.com/pt/products'));
    }

    // ---- 8. API locale parameter -----------------------------------------
    {
        const en = await (await fetch(BASE + '/api/products?locale=en')).json();
        const pt = await (await fetch(BASE + '/api/products?locale=pt')).json();
        const de = await (await fetch(BASE + '/api/products?locale=de')).json();
        check('API ?locale=pt returns Portuguese descriptions',
            pt.products?.[0]?.desc && pt.products[0].desc !== en.products[0].desc,
            (pt.products?.[0]?.desc || '').slice(0, 48));
        check('API ?locale=de returns German descriptions',
            de.products?.[0]?.desc !== en.products[0].desc);
        check('API falls back to English for unknown locale',
            (await (await fetch(BASE + '/api/products?locale=xx')).json()).products[0].desc === en.products[0].desc);
    }

    await browser.close();
    const failed = results.filter(item => !item.ok);
    fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'reports', 'i18n-chrome-results.json'), JSON.stringify({
        baseUrl: BASE, generatedAt: new Date().toISOString(), total: results.length, failed: failed.length, results,
    }, null, 2) + '\n');
    console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
    if (failed.length) process.exitCode = 1;
};

main().catch(error => { console.error(error); process.exit(1); });
