import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stagePublication, publicationProgress } from '../functions/_utils/article-publication.js';
import worker from '../workers/article-publication.js';
import { onRequestGet } from '../functions/api/articles/index.js';
import { onRequestGet as adminGet, onRequestPost as adminPost } from '../functions/api/pepadm.js';
import { createToken } from '../functions/_utils/crypto.js';

const sourceArticle = {
    slug: 'example-article', title: 'Example article',
    content: '## Introduction\n\nRead [the reference](https://example.com).',
    excerpt: '', cover_image: '', cover_alt: '', seo_title: 'Example', search_description: 'Example description',
};

function testDatabase() {
    const sqlite = new DatabaseSync(':memory:');
    for (const file of ['schema.sql', 'migrate-article-publication.sql', 'migrate-article-publication-en-only.sql', 'migrate-article-publication-en-only-cleanup.sql']) {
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

test('English publication stages one item per article and commits atomically', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    const template = { ...sourceArticle };
    const generatedExcerpt = 'An overview of the article and its limitations.';
    let summaryCalls = 0;
    const env = { DB: database, DEEPSEEK_API_KEY: 'test-key' };
    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        assert.equal(request.max_tokens, 512);
        summaryCalls++;
        return Response.json({ choices: [{ finish_reason: 'stop', message: {
            content: JSON.stringify({ excerpt: generatedExcerpt }),
        } }] });
    });

    const count = table => sqlite.prepare('SELECT count(*) AS n FROM ' + table).get().n;
    const settle = async name => {
        for (let tick = 0; tick < 8; tick++) {
            const state = await publicationProgress(database, name);
            if (['failed', 'published', 'cancelled'].includes(state.status)) return state;
            await worker.scheduled(null, env);
        }
        throw new Error('publication did not settle: ' + name);
    };

    await stagePublication(database, 'test', [template, { ...template, slug: 'second' }]);
    const publishedState = await settle('test');
    assert.equal(publishedState.status, 'published');
    assert.equal(summaryCalls, 2);
    assert.equal(sqlite.prepare('SELECT excerpt FROM articles WHERE slug = ?').get(template.slug).excerpt, generatedExcerpt);
    assert.equal(count('articles'), 2);
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name='article_translations'").get().n, 0);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publication_items WHERE publication_id = ?').get('test').n, 2);

    const response = await onRequestGet({
        request: new Request('https://example.com/api/articles?locale=en&slug=' + template.slug), env,
    });
    const { article } = await response.json();
    assert.equal(article.seo_title, 'Example');
    assert.match(article.content, /Introduction/);
    assert.deepEqual(article.versions, ['en']);
    assert.equal((await onRequestGet({
        request: new Request('https://example.com/api/articles?locale=es&slug=' + template.slug), env,
    })).status, 404);

    const old = sqlite.prepare('SELECT id, slug, editor_updated_at FROM articles WHERE slug = ?').get(template.slug);
    await stagePublication(database, 'conflict', [
        { ...template, ...old, slug: 'renamed', title: 'Updated title' },
        { ...template, slug: 'late-conflict' },
    ]);
    sqlite.prepare("INSERT INTO articles (slug, title, excerpt, content, author) VALUES ('late-conflict','Other','','Old','Test')").run();
    assert.equal((await settle('conflict')).status, 'failed');
    assert.equal(sqlite.prepare('SELECT slug, title FROM articles WHERE id = ?').get(old.id).slug, template.slug);
    assert.equal(sqlite.prepare("SELECT title FROM articles WHERE slug = 'late-conflict'").get().title, 'Other');
});

test('authenticated publish accepts one article and joins a repeated submission', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    const env = { DB: database, BLOG_ADM_PASS: 'test-password', JWT_SECRET: 'test-secret' };
    const token = await createToken({ role: 'blog_admin' }, env.JWT_SECRET, 86400);
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };
    const url = 'https://example.com/api/pepadm';
    const post = body => adminPost({ request: new Request(url, {
        method: 'POST', headers, body: JSON.stringify(body),
    }), env });

    const valid = { slug: 'example', title: 'Example', content: '## Intro\n\n[Reference](https://example.com)' };
    const invalid = { ...valid, content: '![Cover][image]\n\n[image]: https://example.com/photo.jpg' };
    assert.equal((await post({ action: 'publish', publicationId: crypto.randomUUID(), ...invalid })).status, 400);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 0);

    const body = { action: 'publish', publicationId: crypto.randomUUID(), ...valid };
    assert.equal((await post(body)).status, 202);
    assert.equal((await post(body)).status, 202);
    const status = await adminGet({ request: new Request(url + '?publication=' + body.publicationId, { headers }), env });
    const { publication } = await status.json();
    assert.equal(publication.status, 'queued');
    assert.equal(publication.items.length, 1);
    assert.equal(publication.items[0].locale, 'en');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 1);
    // A second publish click with a fresh UUID but the same English draft must join
    // the queued task instead of creating a duplicate.
    const duplicate = await post({ action: 'publish', publicationId: crypto.randomUUID(), ...valid });
    assert.equal((await duplicate.json()).publicationId, body.publicationId);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 1);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM articles').get().n, 0);
    const history = await adminGet({ request: new Request(url + '?publications', { headers }), env });
    assert.deepEqual((await history.json()).publications.map(job => job.id), [body.publicationId]);
    assert.equal((await adminGet({ request: new Request(url + '?publications'), env })).status, 401);
});
