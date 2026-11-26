import { articleTranslationModel, articleTranslationPromptVersion, translateArticle, translationLocales } from './article-translation.js';
import { articleImageUrl, isArticleR2Image } from '../../src/data/articleImages.js';
import { articleMarkdownStructure } from './article-markdown.js';

export async function validatePublication(db, articles) {
    if (!Array.isArray(articles) || !articles.length || articles.length > 20) {
        throw new Error('每个批次须包含 1 至 20 篇文章');
    }
    const slugs = new Set();
    const articleIds = new Set();
    const candidateSlugs = JSON.stringify(articles.map(article => article?.slug ?? null));
    const candidateIds = JSON.stringify(articles.map(article => article?.id ?? null));
    const [existing, reserved] = await db.batch([
        db.prepare(`SELECT id, slug, editor_updated_at, faq_json, excerpt FROM articles
            WHERE slug IN (SELECT value FROM json_each(?)) OR id IN (SELECT value FROM json_each(?))`)
            .bind(candidateSlugs, candidateIds),
        db.prepare('SELECT slug, article_id FROM article_slug_aliases WHERE slug IN (SELECT value FROM json_each(?))')
            .bind(candidateSlugs),
    ]);
    const byId = new Map(existing.results.map(row => [row.id, row]));
    const bySlug = new Map(existing.results.map(row => [row.slug, row.id]));
    const aliases = new Map(reserved.results.map(row => [row.slug, row.article_id]));
    const snapshots = [];
    for (const [index, article] of articles.entries()) {
        if (!article || typeof article.slug !== 'string' ||
            !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,179}$/u.test(article.slug) ||
            typeof article.title !== 'string' || !article.title.trim() ||
            typeof article.content !== 'string' || !article.content.trim() ||
            article.content.length > 48000 || slugs.has(article.slug)) {
            throw new Error('第 ' + (index + 1) + ' 篇文章字段无效或 URL 别名重复');
        }
        const cover = typeof article.cover_image === 'string' ? articleImageUrl(article.cover_image.trim()) : '';
        if ((cover && !isArticleR2Image(cover)) || articleMarkdownStructure(article.content).images
            .some(url => !isArticleR2Image(articleImageUrl(url)))) {
            throw new Error(article.slug + ' 的图片必须使用有效的 R2 地址');
        }
        if (article.id != null && (!Number.isSafeInteger(article.id) || article.id < 1 || articleIds.has(article.id))) {
            throw new Error(article.slug + ' 的文章 ID 无效或重复');
        }
        if (article.id != null) articleIds.add(article.id);
        const existing = byId.get(article.id);
        if (article.id != null && (!existing || (article.editor_updated_at ?? null) !== existing.editor_updated_at)) {
            throw new Error(article.slug + ' 的文章已变更，请重新加载');
        }
        const taken = bySlug.get(article.slug);
        if (taken && taken !== existing?.id) throw new Error(article.slug + ' 已被其他文章使用');
        const alias = aliases.get(article.slug);
        if (alias && alias !== existing?.id) throw new Error(article.slug + ' 是其他文章的保留别名');
        const snapshot = { id: existing?.id ?? null, slug: article.slug, title: article.title.trim(),
            content: article.content, cover_image: cover || null, editor_updated_at: existing?.editor_updated_at ?? null,
            excerpt: article.excerpt ?? existing?.excerpt ?? '',
            faq_json: article.faq_json ?? existing?.faq_json ?? null };
        for (const field of ['excerpt', 'cover_alt', 'search_description', 'seo_title', 'seo_keywords', 'related_products']) {
            const value = article[field] ?? snapshot[field] ?? '';
            if (typeof value !== 'string') throw new Error(article.slug + ' 的 ' + field + ' 必须为文本');
            snapshot[field] = value;
        }
        snapshot.indexable = article.indexable === false ? 0 : 1;
        if (typeof snapshot.faq_json === 'string') snapshot.faq_json = JSON.parse(snapshot.faq_json);
        if (snapshot.faq_json != null && !Array.isArray(snapshot.faq_json)) throw new Error(article.slug + ' 的 FAQ 必须为数组');
        snapshot.seo_title ||= snapshot.title;
        slugs.add(article.slug);
        snapshots.push(snapshot);
    }
    return snapshots;
}

export async function stagePublication(db, id, articles) {
    const snapshots = await validatePublication(db, articles);
    const locales = ['en', ...Object.keys(translationLocales)];
    await db.batch([
        db.prepare("INSERT INTO article_publications (id, status) VALUES (?, 'queued')").bind(id),
        db.prepare(`INSERT INTO article_publication_items (publication_id, slug, locale, content_json)
            SELECT ?, json_extract(source.value, '$.slug'), locales.value,
                CASE WHEN locales.value = 'en' THEN source.value ELSE NULL END
            FROM json_each(?) AS source CROSS JOIN json_each(?) AS locales`)
            .bind(id, JSON.stringify(snapshots), JSON.stringify(locales)),
    ]);
}

export async function translatePublicationItem(env, id, slug, locale) {
    const source = await env.DB.prepare(`SELECT content_json FROM article_publication_items
        WHERE publication_id = ? AND slug = ? AND locale = 'en'`).bind(id, slug).first();
    if (!source) throw new Error('找不到英文原稿');
    const target = await env.DB.prepare(`SELECT content_json FROM article_publication_items
        WHERE publication_id = ? AND slug = ? AND locale = ?`).bind(id, slug, locale).first();
    if (!target || !Object.hasOwn(translationLocales, locale)) throw new Error('找不到翻译任务');
    if (target.content_json) return;
    await env.DB.prepare(`UPDATE article_publication_items SET started_at = CURRENT_TIMESTAMP, error = NULL
        WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`).bind(id, slug, locale).run();
    try {
        const result = await translateArticle(env, JSON.parse(source.content_json), locale);
        await env.DB.prepare(`UPDATE article_publication_items SET content_json = ?, error = NULL, prompt_version = ?, model = ?
            WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`)
            .bind(JSON.stringify(result), articleTranslationPromptVersion, articleTranslationModel(env), id, slug, locale).run();
    } catch (error) {
        await env.DB.prepare(`UPDATE article_publication_items SET error = ?
            WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`)
            .bind(error.message, id, slug, locale).run();
        throw error;
    }
}

export async function publicationProgress(db, id) {
    const publication = await db.prepare('SELECT * FROM article_publications WHERE id = ?')
        .bind(id).first();
    if (!publication) return null;
    const { results } = await db.prepare(`SELECT slug, locale, content_json IS NOT NULL AS complete, error, started_at,
        CASE WHEN locale <> 'en' THEN json_extract(content_json, '$.review_notes') END AS review_notes
        FROM article_publication_items WHERE publication_id = ? ORDER BY slug, locale`).bind(id).all();
    const active = publication.status === 'queued' && publication.lease_until > Date.now() / 1000;
    return { ...publication, active, items: results.map(({ review_notes, ...item }) => ({
        ...item, processing: active && !item.complete && !item.error && !!item.started_at,
        reviewNotes: review_notes ? JSON.parse(review_notes) : [],
    })) };
}
