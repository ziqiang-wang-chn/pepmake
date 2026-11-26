import {
    articleTranslationModel,
    articleTranslationPromptVersion,
    translateArticle,
    translationLocales,
} from './article-translation.js';

/** Locales that are machine-translated from the English source row. */
export const BACKFILL_LOCALES = Object.keys(translationLocales);

const normalizeTime = value => String(value ?? '').replace('T', ' ').slice(0, 19);

/**
 * Inventory of published articles whose translation set is incomplete or older
 * than the English article. Read-only: safe to call against any database.
 */
export async function translationGaps(db) {
    const { results: articles } = await db.prepare(
        'SELECT id, slug, title, editor_updated_at FROM articles WHERE is_published = 1 ORDER BY id'
    ).all();
    const { results: rows } = await db.prepare(`SELECT t.article_id, t.locale, p.created_at AS translated_at
        FROM article_translations AS t JOIN article_publications AS p ON p.id = t.publication_id`).all();

    const present = new Map();
    for (const row of rows) present.set(row.article_id + ':' + row.locale, row);

    const items = [];
    let missingCount = 0;
    let staleCount = 0;
    for (const article of articles) {
        const have = [];
        const missing = [];
        const stale = [];
        for (const locale of BACKFILL_LOCALES) {
            const row = present.get(article.id + ':' + locale);
            if (!row) {
                missing.push(locale);
                missingCount += 1;
                continue;
            }
            have.push(locale);
            // A translation produced before the last English edit no longer matches it.
            if (normalizeTime(row.translated_at) < normalizeTime(article.editor_updated_at)) {
                stale.push(locale);
                staleCount += 1;
            }
        }
        if (missing.length || stale.length) {
            items.push({
                id: article.id,
                slug: article.slug,
                title: article.title,
                editor_updated_at: article.editor_updated_at,
                present: have,
                missing,
                stale,
            });
        }
    }

    return {
        generatedAt: new Date().toISOString(),
        sourceLocale: 'en',
        locales: BACKFILL_LOCALES,
        totals: {
            articles: articles.length,
            complete: articles.length - items.length,
            incomplete: items.length,
            missingTranslations: missingCount,
            staleTranslations: staleCount,
        },
        articles: items,
    };
}

function sourceFromRow(row) {
    return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        excerpt: row.excerpt ?? '',
        content: row.content,
        cover_alt: row.cover_alt ?? '',
        seo_title: row.seo_title ?? row.title,
        search_description: row.search_description ?? '',
        seo_keywords: row.seo_keywords ?? '',
        faq_json: row.faq_json ? JSON.parse(row.faq_json) : [],
        editor_updated_at: row.editor_updated_at,
    };
}

/**
 * Translate the missing (or stale) locales of already-published articles and
 * write them straight into article_translations. Nothing else is rewritten:
 * the English article row keeps its slug, content and timestamps.
 *
 * Each article/locale pair is independent, so a failing pair is reported and
 * skipped instead of aborting the whole run.
 */
export async function backfillTranslations(env, options = {}) {
    if (!env.DEEPSEEK_API_KEY) {
        const error = new Error('DEEPSEEK_API_KEY 未配置，无法生成译文。');
        error.status = 503;
        throw error;
    }
    const gaps = await translationGaps(env.DB);
    const wantedSlugs = Array.isArray(options.slugs) && options.slugs.length
        ? new Set(options.slugs.map(String))
        : null;
    const wantedLocales = Array.isArray(options.locales) && options.locales.length
        ? new Set(options.locales.filter(locale => BACKFILL_LOCALES.includes(locale)))
        : new Set(BACKFILL_LOCALES);
    const limit = Number.isSafeInteger(options.limit) && options.limit > 0
        ? Math.min(options.limit, 20)
        : 5;

    const targets = [];
    for (const article of gaps.articles) {
        if (wantedSlugs && !wantedSlugs.has(article.slug)) continue;
        for (const locale of article.missing) {
            if (wantedLocales.has(locale)) targets.push({ slug: article.slug, id: article.id, locale });
        }
    }
    const batch = targets.slice(0, limit);
    if (!batch.length) {
        return { publicationId: null, done: [], failed: [], remaining: 0, gaps };
    }

    const publicationId = 'backfill-' + new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14) +
        '-' + crypto.randomUUID().slice(0, 8);
    // Inserting with status = published does not fire article_publication_commit,
    // so this row is only a provenance record for the translation rows below.
    await env.DB.prepare("INSERT INTO article_publications (id, status) VALUES (?, 'published')")
        .bind(publicationId).run();

    const done = [];
    const failed = [];
    for (const target of batch) {
        try {
            const row = await env.DB.prepare(
                'SELECT id, slug, title, excerpt, content, cover_alt, seo_title, search_description, seo_keywords, faq_json, editor_updated_at FROM articles WHERE id = ? AND is_published = 1'
            ).bind(target.id).first();
            if (!row) throw new Error('文章已下线或不存在');
            const translated = await translateArticle(env, sourceFromRow(row), target.locale);
            await env.DB.prepare(`INSERT INTO article_translations (article_id, locale, content_json, publication_id)
                VALUES (?, ?, ?, ?) ON CONFLICT(article_id, locale) DO UPDATE
                SET content_json = excluded.content_json, publication_id = excluded.publication_id`)
                .bind(row.id, target.locale, JSON.stringify(translated), publicationId).run();
            await env.DB.prepare(`INSERT INTO article_publication_items
                (publication_id, slug, locale, content_json, prompt_version, model)
                VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(publication_id, slug, locale) DO UPDATE
                SET content_json = excluded.content_json`)
                .bind(publicationId, row.slug, target.locale, JSON.stringify(translated),
                    articleTranslationPromptVersion, articleTranslationModel(env)).run();
            done.push({ slug: row.slug, locale: target.locale });
        } catch (error) {
            failed.push({ slug: target.slug, locale: target.locale, error: error.message });
        }
    }

    return {
        publicationId: done.length ? publicationId : null,
        done,
        failed,
        // Re-inventory so the caller learns how much work is still queued.
        remaining: Math.max(0, targets.length - done.length),
        gaps: await translationGaps(env.DB),
    };
}
