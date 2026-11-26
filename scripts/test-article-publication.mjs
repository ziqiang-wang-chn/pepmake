import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stagePublication, publicationProgress } from '../functions/_utils/article-publication.js';
import worker from '../workers/article-publication.js';
import { onRequestGet } from '../functions/api/articles/index.js';
import { onRequestGet as adminGet, onRequestPost as adminPost } from '../functions/api/pepadm.js';
import { createToken } from '../functions/_utils/crypto.js';
import { articleImportTemplate, readArticleBatch } from '../src/data/articleImport.js';

function testDatabase() {
    const sqlite = new DatabaseSync(':memory:');
    for (const file of ['schema.sql', 'migrate-article-publication.sql']) {
        sqlite.exec(readFileSync(new URL('../sql/' + file, import.meta.url), 'utf8'));
    }
    const database = {
        prepare(sql) {
            const statement = sqlite.prepare(sql);
            const bind = (...params) => ({
                first: async () => statement.get(...params),
                all: async () => ({ results: statement.all(...params) }),
                run: async () => ({ meta: statement.run(...params) }),
            });
            return { ...bind(), bind };
        },
        async batch(statements) {
            sqlite.exec('BEGIN');
            try {
                const results = [];
                for (const statement of statements) results.push(await (statement.all || statement.run)());
                sqlite.exec('COMMIT');
                return results;
            } catch (error) {
                sqlite.exec('ROLLBACK');
                throw error;
            }
        },
    };
    return { database, sqlite };
}

test('publication is atomic across articles and languages, including retries and commit conflicts', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    const [template] = await readArticleBatch(new File([articleImportTemplate()], 'template.zip'));
    assert.match(template.content, /\[the reference\]/);
    const env = { DB: database, DEEPSEEK_API_KEY: 'test-key' };
    let failFrench = false;
    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        if (failFrench && request.messages[0].content.includes('French for France')) {
            return new Response(null, { status: 429 });
        }
        const source = JSON.parse(request.messages[1].content);
        const translation = {
            title: 'Localized title', excerpt: 'Summary', content: source.content.replace('Introduction', 'Localized heading'),
            cover_alt: '', seo_title: 'Localized SEO', search_description: 'Description',
            seo_keywords: '', faq_json: [], review_notes: [],
        };
        return Response.json({
            choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(translation) } }],
        });
    });

    const count = table => sqlite.prepare('SELECT count(*) AS n FROM ' + table).get().n;
    await stagePublication(database, 'test', [template, { ...template, slug: 'second' }]);
    await worker.scheduled(null, env);
    assert.equal(count('articles'), 0);
    failFrench = true;
    await worker.scheduled(null, env);
    assert.equal((await publicationProgress(database, 'test')).status, 'failed');
    assert.equal(count('articles'), 0);
    assert.equal(count('article_translations'), 0);
    sqlite.prepare("UPDATE article_publications SET status = 'queued' WHERE id = ?").run('test');
    failFrench = false;
    await worker.scheduled(null, env);
    assert.equal((await publicationProgress(database, 'test')).status, 'published');
    assert.equal(count('articles'), 2);
    assert.equal(count('article_translations'), 6);

    for (const locale of ['es', 'fr', 'de']) {
        const response = await onRequestGet({
            request: new Request('https://example.com/api/articles?locale=' + locale + '&slug=' + template.slug), env,
        });
        const { article } = await response.json();
        assert.equal(article.seo_title, 'Localized SEO');
        assert.deepEqual(article.heading_ids, ['introduction']);
        assert.equal(article.versions.length, 4);
    }

    const old = sqlite.prepare('SELECT id, slug, editor_updated_at FROM articles WHERE slug = ?').get(template.slug);
    await stagePublication(database, 'conflict', [
        { ...template, ...old, slug: 'renamed', title: 'Updated title' },
        { ...template, slug: 'late-conflict' },
    ]);
    sqlite.prepare("INSERT INTO articles (slug, title, excerpt, content, author) VALUES ('late-conflict','Other','','Old','Test')").run();
    await worker.scheduled(null, env);
    await worker.scheduled(null, env);
    assert.equal((await publicationProgress(database, 'conflict')).status, 'failed');
    assert.equal(sqlite.prepare('SELECT slug, title FROM articles WHERE id = ?').get(old.id).slug, template.slug);
    assert.equal(sqlite.prepare("SELECT title FROM articles WHERE slug = 'late-conflict'").get().title, 'Other');
    assert.equal(count('article_translations'), 6);
});

test('authenticated batch preflight and repeated submission create one staged publication', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    const env = { DB: database, BLOG_ADM_PASS: 'test-password', JWT_SECRET: 'test-secret' };
    const token = await createToken({ role: 'blog_admin' }, env.JWT_SECRET, 1800);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };
    const url = 'https://example.com/api/pepadm';
    const post = body => adminPost({ request: new Request(url, {
        method: 'POST', headers, body: JSON.stringify(body),
    }), env });

    const valid = { slug: 'example', title: 'Example', content: '## Intro\n\n[Reference](https://example.com)' };
    const invalid = { ...valid, content: '![Cover][image]\n\n[image]: https://example.com/photo.jpg' };
    assert.equal((await post({ action: 'validate-batch', articles: [valid, invalid] })).status, 400);
    assert.equal((await post({ action: 'validate-batch', articles: [invalid] })).status, 400);
    assert.equal((await post({ action: 'validate-batch', articles: [valid] })).status, 200);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 0);

    const body = { action: 'publish-batch', publicationId: crypto.randomUUID(), articles: [valid] };
    assert.equal((await post(body)).status, 202);
    assert.equal((await post(body)).status, 202);
    const status = await adminGet({ request: new Request(url + '?publication=' + body.publicationId, { headers }), env });
    const { publication } = await status.json();
    assert.equal(publication.status, 'queued');
    assert.equal(publication.items.filter(item => item.complete).length, 1);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 1);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM articles').get().n, 0);
    const history = await adminGet({ request: new Request(url + '?publications', { headers }), env });
    assert.deepEqual((await history.json()).publications.map(job => job.id), [body.publicationId]);
    assert.equal((await adminGet({ request: new Request(url + '?publications'), env })).status, 401);
});
