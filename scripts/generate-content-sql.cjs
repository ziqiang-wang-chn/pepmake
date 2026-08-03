const fs = require('fs');
const path = require('path');

const articlesDir = path.join(__dirname, '..', 'content', 'articles');
const descFile = path.join(__dirname, '..', 'content', 'product-descriptions.json');
const outputName = process.env.CONTENT_SQL_OUTPUT || 'content_batch_1.sql';
const filterSlugs = (process.env.CONTENT_SLUGS || '').split(',').map(s => s.trim()).filter(Boolean);
const updateMode = process.env.CONTENT_SQL_MODE === 'update';

const esc = (s) => String(s ?? '').replace(/'/g, "''");
const now = new Date().toISOString().split('T')[0];

const lines = [];

const articleFiles = fs.readdirSync(articlesDir).filter(f => f.endsWith('.json')).sort();
for (const f of articleFiles) {
    const a = JSON.parse(fs.readFileSync(path.join(articlesDir, f), 'utf8'));
    if (filterSlugs.length > 0 && !filterSlugs.includes(a.slug)) continue;
    if (updateMode) {
        lines.push(`UPDATE articles SET title = '${esc(a.title)}', excerpt = '${esc(a.excerpt)}', content = '${esc(a.content)}', category = '${esc(a.category)}', author = '${esc(a.author)}', author_role = '${esc(a.authorRole)}', published_at = '${esc(a.publishedAt || now)}', read_time = '${esc(a.readTime)}', tags = '${esc(a.tags)}', cover_image = '${esc(a.cover || '')}', related_products = '${esc(a.relatedProducts || '')}', faq_json = '${esc(JSON.stringify(a.faq || []))}' WHERE slug = '${esc(a.slug)}';`);
    } else {
        lines.push(`INSERT OR REPLACE INTO articles (slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, related_products, faq_json, is_published, created_at) VALUES ('${esc(a.slug)}', '${esc(a.title)}', '${esc(a.excerpt)}', '${esc(a.content)}', '${esc(a.category)}', '${esc(a.author)}', '${esc(a.authorRole)}', '${esc(a.publishedAt || now)}', '${esc(a.readTime)}', '${esc(a.tags)}', '${esc(a.cover || '')}', '${esc(a.relatedProducts || '')}', '${esc(JSON.stringify(a.faq || []))}', 1, datetime('now'));`);
    }
}

if (!updateMode) {
    const descs = JSON.parse(fs.readFileSync(descFile, 'utf8'));
    for (const [id, desc] of Object.entries(descs)) {
        lines.push(`UPDATE products SET description = '${esc(desc)}' WHERE id = '${esc(id)}';`);
    }
}

const out = path.join(__dirname, '..', 'sql', outputName);
fs.writeFileSync(out, lines.join('\n') + '\n');
const articleCount = lines.filter(l => l.startsWith('INSERT')).length;
const updateCount = lines.filter(l => l.startsWith('UPDATE')).length;
console.log(`Generated ${out}: ${articleCount} articles, ${updateCount} product descriptions.`);
