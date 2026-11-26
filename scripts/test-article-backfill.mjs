import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { backfillTranslations, translationGaps } from '../functions/_utils/article-backfill.js';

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

function seedArticle(sqlite, slug) {
    sqlite.prepare(`INSERT INTO articles (slug, title, excerpt, content, seo_title, search_description, seo_keywords,
        faq_json, author, is_published, published_at, editor_updated_at)
        VALUES (?, ?, '', ?, ?, ?, '', '[]', 'PEPMAKE Research Team', 1, '2026-01-01 10:00:00', '2026-01-01T10:00:00.000Z')`)
        .run(slug, 'COA review of ' + slug, '## Overview\n\nHPLC purity 99.2%', 'COA review', 'COA notes');
}

test('translation gaps list missing locales and backfill fills them without touching the article row', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    seedArticle(sqlite, 'first-article');
    seedArticle(sqlite, 'second-article');

    const gaps = await translationGaps(database);
    assert.equal(gaps.totals.articles, 2);
    assert.equal(gaps.totals.incomplete, 2);
    assert.equal(gaps.totals.missingTranslations, 8);
    assert.deepEqual(gaps.articles[0].missing, ['es', 'pt', 'fr', 'de']);

    const before = sqlite.prepare('SELECT slug, title, editor_updated_at FROM articles WHERE slug = ?').get('first-article');

    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        const source = JSON.parse(request.messages[1].content);
        return Response.json({
            choices: [{
                finish_reason: 'stop',
                message: {
                    content: JSON.stringify({
                        title: 'Análisis de COA', excerpt: 'Resumen',
                        content: source.content.replace('Overview', 'Visión general'),
                        cover_alt: '', seo_title: 'COA', search_description: 'Notas de COA',
                        seo_keywords: '', faq_json: [], review_notes: [],
                    }),
                },
            }],
        });
    });

    const env = { DB: database, DEEPSEEK_API_KEY: 'test-key' };
    const first = await backfillTranslations(env, { limit: 2 });
    assert.equal(first.done.length, 2);
    assert.equal(first.failed.length, 0);
    assert.equal(first.remaining, 6);
    assert.match(first.publicationId, /^backfill-/);
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM article_translations').get().n, 2);
    assert.deepEqual(
        sqlite.prepare('SELECT slug, title, editor_updated_at FROM articles WHERE slug = ?').get('first-article'),
        before,
    );

    const after = await translationGaps(database);
    assert.equal(after.totals.missingTranslations, 6);
    assert.equal(after.articles[0].present.length, 2);

    // A locale that already exists is not translated twice.
    const second = await backfillTranslations(env, { slugs: ['first-article'], locales: ['es'] });
    assert.equal(second.done.length, 0);
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM article_translations').get().n, 2);
});

test('backfill refuses to run without a translation key', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    seedArticle(sqlite, 'needs-key');
    await assert.rejects(
        backfillTranslations({ DB: database }, {}),
        /DEEPSEEK_API_KEY/,
    );
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM article_translations').get().n, 0);
});

test('a failing locale is reported and skipped, the rest still lands', async context => {
    const { database, sqlite } = testDatabase();
    context.after(() => sqlite.close());
    seedArticle(sqlite, 'partial');
    context.mock.method(globalThis, 'fetch', async (_url, options) => {
        const request = JSON.parse(options.body);
        if (request.messages[0].content.includes('French for France')) return new Response(null, { status: 429 });
        const source = JSON.parse(request.messages[1].content);
        return Response.json({
            choices: [{
                finish_reason: 'stop',
                message: {
                    content: JSON.stringify({
                        title: 'COA', excerpt: 'Resumen', content: source.content,
                        cover_alt: '', seo_title: 'COA', search_description: 'COA',
                        seo_keywords: '', faq_json: [], review_notes: [],
                    }),
                },
            }],
        });
    });
    const result = await backfillTranslations({ DB: database, DEEPSEEK_API_KEY: 'test-key' }, { limit: 4 });
    assert.deepEqual(result.done.map(item => item.locale).sort(), ['de', 'es', 'pt']);
    assert.equal(result.failed.length, 1);
    assert.equal(result.failed[0].locale, 'fr');
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM article_translations').get().n, 3);
});
