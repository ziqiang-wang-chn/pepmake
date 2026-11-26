/**
 * Expand public/sitemap.xml to all five storefront locales.
 *
 * Reads the existing sitemap, keeps every original entry, and for each
 * non-article route emits one URL per locale (en, es, pt, fr, de) with
 * xhtml:link alternates plus an x-default pointer to the English URL.
 *
 * Article URLs (/blog/<slug>) are left untouched here: their per-locale
 * variants only exist once a translation has been published, and the
 * article sitemap is produced by the edge worker from D1.
 *
 * Usage:
 *   node scripts/expand-sitemap-locales.mjs           # rewrite in place
 *   node scripts/expand-sitemap-locales.mjs --check    # report only
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml');

const SITE = 'https://pepmake.com';
const LOCALES = ['en', 'es', 'pt', 'fr', 'de'];
const LOCALE_HREF = { en: 'en', es: 'es', pt: 'pt', fr: 'fr', de: 'de' };
const CHECK_ONLY = process.argv.includes('--check');

const today = new Date().toISOString().slice(0, 10);

function localePath(locale, pathname) {
    const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    if (locale === 'en') return clean === '' ? '/' : clean;
    return clean === '/' ? `/${locale}` : `/${locale}${clean}`;
}

function parseEntries(xml) {
    // Tolerate both shapes: plain <loc><lastmod> entries and already-expanded
    // entries that carry xhtml:link alternates between <loc> and <lastmod>.
    const entries = [];
    for (const block of xml.split('<url>').slice(1)) {
        const loc = block.match(/<loc>([^<]+)<\/loc>/);
        if (!loc) continue;
        const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/);
        entries.push({ loc: loc[1].trim(), lastmod: (lastmod?.[1] || today).trim() });
    }
    return entries;
}

function alternatesFor(pathname, lastmod) {
    const links = LOCALES.map(locale => {
        const href = `${SITE}${localePath(locale, pathname)}`;
        return `    <xhtml:link rel="alternate" hreflang="${LOCALE_HREF[locale]}" href="${href}" />`;
    });
    links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${pathname === '/' ? '/' : pathname}" />`);
    return `${links.join('\n')}\n    <lastmod>${lastmod}</lastmod>`;
}

function buildUrl(pathname, lastmod) {
    return `  <url>\n    <loc>${SITE}${pathname}</loc>\n${alternatesFor(pathname, lastmod)}\n  </url>`;
}

const raw = fs.readFileSync(SITEMAP, 'utf8');
const entries = parseEntries(raw);
if (!entries.length) {
    console.error('No <url> entries found in public/sitemap.xml — aborting.');
    process.exit(1);
}

const seen = new Set();
const staticUrls = [];
const articleEntries = [];
const englishOnly = [];

for (const entry of entries) {
    let pathname = entry.loc.replace(SITE, '') || '/';
    // Skip any already-prefixed locale URL; we regenerate them.
    const prefixed = pathname.match(/^\/(es|pt|fr|de)(\/|$)/);
    if (prefixed) {
        pathname = pathname.replace(/^\/(es|pt|fr|de)/, '') || '/';
    }
    if (pathname.startsWith('/blog/')) {
        if (!seen.has(entry.loc)) {
            articleEntries.push(entry);
            seen.add(entry.loc);
        }
        continue;
    }
    if (!seen.has(pathname)) {
        // Localized product detail pages are canonicalised to English and
        // marked noindex, so they must not appear as localized sitemap entries.
        if (/^\/products\/[^/]+$/.test(pathname)) {
            englishOnly.push({ pathname, lastmod: entry.lastmod });
        } else {
            staticUrls.push({ pathname, lastmod: entry.lastmod });
        }
        seen.add(pathname);
    }
}

const blocks = [];
for (const item of staticUrls) {
    for (const locale of LOCALES) {
        blocks.push(buildUrl(localePath(locale, item.pathname), item.lastmod));
    }
}
for (const item of englishOnly) {
    blocks.push(`  <url>\n    <loc>${SITE}${item.pathname}</loc>\n    <lastmod>${item.lastmod}</lastmod>\n  </url>`);
}
for (const entry of articleEntries) {
    blocks.push(`  <url>\n    <loc>${entry.loc}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n  </url>`);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n\n${blocks.join('\n\n')}\n\n</urlset>\n`;

const total = staticUrls.length * LOCALES.length + englishOnly.length + articleEntries.length;
const summary = {
    staticPaths: staticUrls.length,
    locales: LOCALES.length,
    staticUrls: staticUrls.length * LOCALES.length,
    englishOnly: englishOnly.length,
    articleUrls: articleEntries.length,
    total,
};

console.log(`static paths: ${summary.staticPaths} x ${summary.locales} locales = ${summary.staticUrls} URLs`);
console.log(`english-only pages: ${summary.englishOnly} URLs`);
console.log(`article URLs kept: ${summary.articleUrls}`);
console.log(`total URLs: ${summary.total}`);

if (CHECK_ONLY) {
    const inSync = raw.replace(/\r\n/g, '\n') === xml;
    console.log(inSync ? 'sitemap is up to date with the five-language expansion.' : 'sitemap is OUT OF DATE — run without --check.');
    process.exit(inSync ? 0 : 1);
}
fs.writeFileSync(SITEMAP, xml, 'utf8');
console.log(`written: ${path.relative(ROOT, SITEMAP)}`);
