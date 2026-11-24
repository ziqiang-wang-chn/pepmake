/** Checks the catalog records and their product-page content. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseSpec } from '../src/data/productDetails.js';

const readJson = (file) => JSON.parse(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
const catalog = readJson('sql/pepmake_products.json');
const specs = readJson('sql/pepmake_product_specs.json');
const details = readJson('content/product-details.json');
const descriptions = readJson('content/product-descriptions.json');
const normalizeSql = fs.readFileSync(new URL('../sql/normalize_products_categories.sql', import.meta.url), 'utf8');
const nameMap = new Map([...normalizeSql.matchAll(/UPDATE products SET name = '([^']*)' WHERE name = '([^']*)'/g)].map(([, name, oldName]) => [oldName, name]));
const namesById = new Map(catalog.map((product) => [product.id, nameMap.get(product.name) || product.name]));
const articles = new Map(fs.readdirSync(new URL('../content/articles/', import.meta.url))
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
        const article = readJson(`content/articles/${name}`);
        return [article.slug, article];
    }));
const sitemap = fs.readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const sitemapProducts = new Set([...sitemap.matchAll(/<loc>https:\/\/pepmake\.com\/products\/([^<]+)<\/loc>/g)].map((match) => match[1]));
const norm = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const slugify = (name) => name.toLowerCase().replace(/\+/g, ' plus ')
    .replace(/([a-z])(\d)/g, '$1-$2').replace(/(\d)([a-z])/g, '$1-$2').replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
const warnings = [];
const errors = [];
const reports = new Set();
const aliasesByName = new Map([...namesById].map(([id, name]) => [norm(name), id]));
const productsBySlug = new Map([...namesById].map(([id, name]) => [slugify(name), id]));

for (const [id, detail] of Object.entries(details)) {
    if (!namesById.has(id)) errors.push(`${id}: detail has no catalog record`);
    for (const alias of detail.aliases || []) {
        const name = norm(alias);
        if (aliasesByName.has(name)) errors.push(`${id}: alias conflicts with a catalog name or alias (${alias})`);
        aliasesByName.set(name, id);
    }
}

for (const [id, name] of namesById) {
    try {
        const detail = details[id];
        assert.equal(detail?.catalogCode, id, 'catalog code is missing or incorrect');
        assert.ok(descriptions[id]?.trim(), 'reviewed description is missing');
        assert.equal(detail.description, descriptions[id], 'reviewed description changed. Rebuild product details');
        assert.ok(sitemapProducts.has(slugify(name)), `product slug is absent from the sitemap (${slugify(name)})`);
        assert.ok(detail.aliases.every((alias) => norm(descriptions[id]).includes(norm(alias))), 'alias is absent from the reviewed description');
        assert.ok(Boolean(detail.composition) === /\bblend\b/i.test(name), 'blend composition is missing or unexpected');
        assert.ok((detail.composition?.split(' + ') || []).every((part) => aliasesByName.has(norm(part))), 'blend contains an unknown product');
        const rows = specs.filter((row) => row.product_id === id).map((row) => parseSpec({ qty: row.specification, price: row.price }));
        assert.ok(rows.length > 0, 'no pack records');
        assert.equal(new Set(rows.map((row) => row.label)).size, rows.length, 'duplicate pack labels');
        assert.ok(rows.every((row) => row.amount > 0 && row.vials > 0 && Number.isFinite(row.price) && row.price > 0), 'invalid pack count, fill or price');
        for (const row of rows) assert.equal(row.vials, 10, `expected 10 vials per box (${row.label})`);
        const labels = new Set(rows.map((row) => row.label));
        if (detail.photoPack) assert.ok(labels.has(detail.photoPack), 'photo assigned to an unknown pack');
        for (const report of detail.coa) {
            assert.ok(/^\/r2\/coa\/[^/]+\.pdf$/i.test(report.url) && report.label, 'invalid sample report');
            assert.ok(!reports.has(report.url), `sample report already assigned (${report.url})`);
            assert.ok(report.spec === null || labels.has(report.spec), `sample report is assigned to an unknown pack (${report.spec})`);
            reports.add(report.url);
        }
        const related = detail.related.map((relation) => relation.id);
        assert.equal(new Set(related).size, related.length, 'duplicate related product');
        assert.ok(related.every((other) => other !== id && details[other]), 'unrecognized related product');
        for (const [slug, note] of Object.entries(detail.articles)) {
            const article = articles.get(slug);
            const namedIds = article?.relatedProducts?.split(',').map((token) => aliasesByName.get(norm(token))) || [];
            assert.ok(note && namedIds.includes(id), `article lacks a matching product relationship (${slug})`);
        }
        const byFill = rows.toSorted((a, b) => a.amount - b.amount);
        for (let index = 1; index < byFill.length; index++) {
            const current = byFill[index];
            const previous = byFill[index - 1];
            if (current.unit === previous.unit && current.vials === previous.vials && current.price < previous.price) {
                warnings.push(`${name}: ${current.label} ($${current.price}) costs less than ${previous.label} ($${previous.price})`);
            }
        }
    } catch (error) {
        errors.push(`${id}: ${error.message}`);
    }
}

for (const slug of sitemapProducts) {
    if (!productsBySlug.has(slug)) errors.push(`Sitemap: unknown product (${slug})`);
}
for (const id of Object.keys(descriptions)) {
    if (!namesById.has(id)) errors.push(`${id}: description has no catalog record`);
}
if (process.argv.includes('--live')) {
    try {
        const response = await fetch('https://pepmake.com/api/coa-list', { signal: AbortSignal.timeout(15000) });
        assert.ok(response.ok, `COA index HTTP ${response.status}`);
        const { coas } = await response.json();
        const published = new Set(coas.filter((report) => report.size > 0).map((report) => report.url));
        for (const url of reports) if (!published.has(url)) errors.push(`Sample report unavailable: ${url}`);
    } catch (error) {
        errors.push(`Live COA validation failed: ${error.message}`);
    }
}

console.log(`Product content audit: ${catalog.length} products, ${specs.length} packs, ${reports.size} archived reports`);
for (const warning of warnings) console.warn(`Review: ${warning}`);
for (const error of errors) console.error(error);
if (errors.length) process.exitCode = 1;
