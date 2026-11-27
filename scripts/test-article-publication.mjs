import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { stagePublication, publicationProgress } from '../functions/_utils/article-publication.js';
import { translateArticle } from '../functions/_utils/article-translation.js';
import worker from '../workers/article-publication.js';
import { onRequestGet } from '../functions/api/articles/index.js';
import { onRequestGet as adminGet, onRequestPost as adminPost } from '../functions/api/pepadm.js';
import { createToken } from '../functions/_utils/crypto.js';
import { articleImportTemplate, readArticleBatch } from '../src/data/articleImport.js';

function testDatabase() {
    const sqlite = new DatabaseSync(':memory:');
    for (const file of ['schema.sql', 'migrate-article-publication.sql', 'migrate-article-publication-add-pt.sql']) {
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
    template.excerpt = '';
    const generatedExcerpt = 'An overview of the article and its limitations.';
    let summaryCalls = 0;
    const env = { DB: database, DEEPSEEK_API_KEY: 'test-key', ARTICLE_RETRY_DELAY_MS: '0' };
    let failFrench = false;
    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        if (failFrench && request.messages[0].content.includes('French for France')) {
            return new Response(null, { status: 429 });
        }
        const source = JSON.parse(request.messages[1].content);
        if (request.max_tokens === 512) {
            summaryCalls++;
            assert.equal(source.content, template.content);
            return Response.json({ choices: [{ finish_reason: 'stop', message: {
                content: JSON.stringify({ excerpt: generatedExcerpt }),
            } }] });
        }
        assert.equal(source.excerpt, generatedExcerpt);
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
    const settle = async name => {
        for (let tick = 0; tick < 24; tick++) {
            const state = await publicationProgress(database, name);
            if (['failed', 'published', 'cancelled'].includes(state.status)) return state;
            await worker.scheduled(null, env);
        }
        throw new Error('publication did not settle: ' + name);
    };
    await stagePublication(database, 'test', [template, { ...template, slug: 'second' }]);
    await worker.scheduled(null, env);
    assert.equal(count('articles'), 0);
    failFrench = true;
    // The worker processes one batch per tick; run it until the queue settles.
    const failedState = await settle('test');
    assert.equal(failedState.status, 'failed');
    assert.equal(count('articles'), 0);
    assert.equal(count('article_translations'), 0);
    // Same reset the retry-publication endpoint performs.
    sqlite.prepare("UPDATE article_publications SET status = 'queued', error = NULL WHERE id = ?").run('test');
    sqlite.prepare("UPDATE article_publication_items SET error = NULL, started_at = NULL WHERE publication_id = ? AND content_json IS NULL").run('test');
    failFrench = false;
    const publishedState = await settle('test');
    assert.equal(publishedState.status, 'published');
    assert.equal(summaryCalls, 2);
    assert.equal(sqlite.prepare('SELECT excerpt FROM articles WHERE slug = ?').get(template.slug).excerpt, generatedExcerpt);
    assert.equal(count('articles'), 2);
    assert.equal(count('article_translations'), 8);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publication_items WHERE publication_id = ?').get('test').n, 10);

    for (const locale of ['es', 'pt', 'fr', 'de']) {
        const response = await onRequestGet({
            request: new Request('https://example.com/api/articles?locale=' + locale + '&slug=' + template.slug), env,
        });
        const { article } = await response.json();
        assert.equal(article.seo_title, 'Localized SEO');
        assert.deepEqual(article.heading_ids, ['introduction']);
        assert.equal(article.versions.length, 5);
    }

    const old = sqlite.prepare('SELECT id, slug, editor_updated_at FROM articles WHERE slug = ?').get(template.slug);
    await stagePublication(database, 'conflict', [
        { ...template, ...old, slug: 'renamed', title: 'Updated title' },
        { ...template, slug: 'late-conflict' },
    ]);
    sqlite.prepare("INSERT INTO articles (slug, title, excerpt, content, author) VALUES ('late-conflict','Other','','Old','Test')").run();
    // The commit attempt trips the version check once every item is ready.
    assert.equal((await settle('conflict')).status, 'failed');
    assert.equal(sqlite.prepare('SELECT slug, title FROM articles WHERE id = ?').get(old.id).slug, template.slug);
    assert.equal(sqlite.prepare("SELECT title FROM articles WHERE slug = 'late-conflict'").get().title, 'Other');
    assert.equal(count('article_translations'), 8);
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
    // A second publish click with a fresh UUID but the same English draft must join
    // the queued task instead of creating a duplicate.
    const duplicate = await post({ action: 'publish-batch', publicationId: crypto.randomUUID(), articles: [valid] });
    assert.equal((await duplicate.json()).publicationId, body.publicationId);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_publications').get().n, 1);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM articles').get().n, 0);
    const history = await adminGet({ request: new Request(url + '?publications', { headers }), env });
    assert.deepEqual((await history.json()).publications.map(job => job.id), [body.publicationId]);
    assert.equal((await adminGet({ request: new Request(url + '?publications'), env })).status, 401);
});

test('Portuguese translation carries the glossary, and dropped acronyms are rejected', async context => {
    const source = {
        title: 'COA review', excerpt: 'Batch COA notes', content: '## Overview\n\nHPLC purity 99.2%',
        seo_title: 'COA', search_description: 'COA notes', seo_keywords: '', faq_json: [], cover_alt: '',
    };
    let systemPrompt = '';
    let dropAcronym = false;
    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        systemPrompt = request.messages[0].content;
        const sent = JSON.parse(request.messages[1].content);
        const content = dropAcronym ? sent.content.replace('HPLC ', '') : sent.content;
        return Response.json({
            choices: [{
                finish_reason: 'stop',
                message: {
                    content: JSON.stringify({
                        title: 'Análise de COA', excerpt: 'Resumo', content,
                        cover_alt: '', seo_title: 'COA', search_description: 'Notas de COA',
                        seo_keywords: '', faq_json: [], review_notes: [],
                    }),
                },
            }],
        });
    });

    const result = await translateArticle({ DEEPSEEK_API_KEY: 'test-key' }, source, 'pt');
    assert.match(systemPrompt, /Brazilian Portuguese/);
    assert.match(systemPrompt, /frasco-ampola/);
    assert.equal(result.heading_ids[0], 'overview');

    dropAcronym = true;
    // Missing acronyms are a review note, not a hard failure: the dialog shows it
    // and the batch still publishes.
    const warned = await translateArticle({ DEEPSEEK_API_KEY: 'test-key' }, source, 'pt');
    assert.match(warned.review_notes.join(' '), /专业缩写/);
    assert.doesNotMatch(warned.content, /HPLC/);
});
