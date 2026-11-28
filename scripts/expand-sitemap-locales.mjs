/**
 * Normalize public/sitemap.xml to the English-only storefront.
 *
 * Retired locale URLs (/es, /pt, /fr, /de) and their xhtml:link alternates are
 * removed. Duplicate paths collapse to one canonical English entry, and
 * article URLs are kept for the edge worker to refresh from D1.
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
const CHECK_ONLY = process.argv.includes('--check');
const today = new Date().toISOString().slice(0, 10);

function isValidLastmod(value) {
    if (!value) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    return value <= today;
}

function parseEntries(xml) {
    const entries = [];
    for (const block of xml.split('<url>').slice(1)) {
        const loc = block.match(/<loc>([^<]+)<\/loc>/);
        if (!loc) continue;
        const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/);
        // Never invent a date: a missing lastmod stays missing (Google ignores
        // lastmod it cannot trust, and a fabricated one is worse than none).
        const value = lastmod?.[1]?.trim() || null;
        entries.push({ loc: loc[1].trim(), lastmod: isValidLastmod(value) ? value : null });
    }
    return entries;
}

const raw = fs.readFileSync(SITEMAP, 'utf8');
const entries = parseEntries(raw);
if (!entries.length) {
    console.error('No <url> entries found in public/sitemap.xml — aborting.');
    process.exit(1);
}

const seen = new Set();
const urls = [];

for (const entry of entries) {
    // Ignore duplicated locale prefixes (/de/pt/... from an older generator).
    let pathname = entry.loc.replace(SITE, '') || '/';
    while (/^\/(es|pt|fr|de)(\/|$)/.test(pathname)) {
        pathname = pathname.replace(/^\/(es|pt|fr|de)/, '') || '/';
    }
    if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');
    if (seen.has(pathname)) continue;
    seen.add(pathname);
    urls.push({ pathname, lastmod: entry.lastmod });
}

urls.sort((a, b) => a.pathname.localeCompare(b.pathname));

const blocks = urls.map(({ pathname, lastmod }) =>
    lastmod
        ? `  <url>\n    <loc>${SITE}${pathname}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
        : `  <url>\n    <loc>${SITE}${pathname}</loc>\n  </url>`);

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n\n${blocks.join('\n\n')}\n\n</urlset>\n`;

console.log(`English URLs: ${urls.length}`);

if (CHECK_ONLY) {
    const inSync = raw.replace(/\r\n/g, '\n') === xml;
    console.log(inSync ? 'sitemap is English-only and up to date.' : 'sitemap is OUT OF DATE — run without --check.');
    process.exit(inSync ? 0 : 1);
}
fs.writeFileSync(SITEMAP, xml, 'utf8');
console.log(`written: ${path.relative(ROOT, SITEMAP)}`);
