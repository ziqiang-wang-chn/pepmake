import { articleTranslationModel, articleTranslationPromptVersion, summarizeEnglishArticle, translateArticle, translationLocales } from './article-translation.js';import { articleImageUrl, isArticleR2Image } from '../../src/data/articleImages.js';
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
    await stageValidatedPublication(db, id, snapshots);
    return snapshots;
}

export async function stageValidatedPublication(db, id, snapshots) {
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

export async function preparePublicationExcerpt(env, id, slug) {
    const source = await env.DB.prepare(`SELECT content_json FROM article_publication_items
        WHERE publication_id = ? AND slug = ? AND locale = 'en'`).bind(id, slug).first();
    if (!source) throw new Error(slug + ' 缺少英文原稿');
    const article = JSON.parse(source.content_json);
    if (article.excerpt?.trim()) return;
    try {
        article.excerpt = await summarizeEnglishArticle(env, article);
        await env.DB.prepare(`UPDATE article_publication_items SET content_json = ?
            WHERE publication_id = ? AND slug = ? AND locale = 'en' AND content_json = ?`)
            .bind(JSON.stringify(article), id, slug, source.content_json).run();
    } catch (error) {
        throw new Error(slug + ' 英文摘要生成失败：' + error.message);
    }
}

export async function translatePublicationItem(env, id, slug, locale) {
    const source = await env.DB.prepare(`SELECT content_json FROM article_publication_items
        WHERE publication_id = ? AND slug = ? AND locale = 'en'`).bind(id, slug).first();
    if (!source) throw new Error('找不到英文原稿');
    const target = await env.DB.prepare(`SELECT content_json FROM article_publication_items
        WHERE publication_id = ? AND slug = ? AND locale = ?`).bind(id, slug, locale).first();
    if (!target || !Object.hasOwn(translationLocales, locale)) throw new Error('找不到翻译任务');
    if (target.content_json) return;
    const running = await env.DB.prepare('SELECT status FROM article_publications WHERE id = ?').bind(id).first();
    if (!running || running.status === 'cancelled') return;
    await env.DB.prepare(`UPDATE article_publication_items SET started_at = CURRENT_TIMESTAMP, error = NULL
        WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`).bind(id, slug, locale).run();
    try {
        const result = await translateArticle(env, JSON.parse(source.content_json), locale);
        const current = await env.DB.prepare('SELECT status FROM article_publications WHERE id = ?').bind(id).first();
        if (!current || current.status === 'cancelled') return;
        await env.DB.prepare(`UPDATE article_publication_items SET content_json = ?, error = NULL, prompt_version = ?, model = ?
            WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`)
            .bind(JSON.stringify(result), articleTranslationPromptVersion, articleTranslationModel(env), id, slug, locale).run();
    } catch (error) {
        // A missing API key is a configuration fault, not a content fault: publish
        // the English source for that locale rather than dead-ending the queue.
        if (error.code === 'PROVIDER_CONFIG' && env.ARTICLE_ALLOW_ENGLISH_FALLBACK !== 'false') {
            const fallback = { ...JSON.parse(source.content_json), fallback_locale: 'en' };
            const notes = Array.isArray(fallback.review_notes) ? fallback.review_notes : [];
            fallback.review_notes = [...notes, '英文兜底发布：翻译服务未配置。'];
            await env.DB.prepare(`UPDATE article_publication_items SET content_json = ?, error = NULL, prompt_version = ?, model = ?
                WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`)
                .bind(JSON.stringify(fallback), 'english-fallback', 'copy-en', id, slug, locale).run();
            return;
        }
        // Persist a structured reason, not a bare sentence: the dialog shows the code,
        // the offending numbers/FAQ entry and whether a repair pass was attempted.
        const payload = JSON.stringify({
            code: error.code || 'TRANSLATION_FAILED',
            message: error.message || '译文生成失败',
            detail: error.detail || {},
            attempts: error.detail?.attempts ?? null,
        });
        await env.DB.prepare(`UPDATE article_publication_items SET error = ?
            WHERE publication_id = ? AND slug = ? AND locale = ? AND content_json IS NULL`)
            .bind(payload, id, slug, locale).run();
        throw error;
    }
}

function decodeItemError(raw) {
    if (!raw) return { error: null, errorInfo: null };
    if (!raw.startsWith('{')) return { error: raw, errorInfo: { code: 'LEGACY', message: raw } };
    try {
        const parsed = JSON.parse(raw);
        return { error: parsed.message || raw, errorInfo: parsed };
    } catch {
        return { error: raw, errorInfo: { code: 'LEGACY', message: raw } };
    }
}

const fingerprintFields = ['title', 'content', 'excerpt', 'cover_image', 'cover_alt', 'search_description',
    'seo_title', 'seo_keywords', 'faq_json', 'indexable'];

/** Stable identity of an English draft, used to avoid starting a duplicate publication. */
export function englishFingerprint(article) {
    return JSON.stringify(Object.fromEntries(fingerprintFields.map(field => [field, article?.[field] ?? null])));
}

/**
 * A publish request for the exact same English draft that is already queued or
 * running must join that task instead of creating a second one.
 */
export async function findReusablePublication(db, snapshots) {
    const { results } = await db.prepare(`SELECT publication.id, item.slug, item.content_json
        FROM article_publications AS publication
        JOIN article_publication_items AS item ON item.publication_id = publication.id
        WHERE item.locale = 'en' AND publication.status IN ('queued', 'ready', 'translating')`)
        .all();
    const active = new Map();
    for (const row of results) {
        if (!active.has(row.id)) active.set(row.id, new Map());
        try {
            active.get(row.id).set(row.slug, englishFingerprint(JSON.parse(row.content_json)));
        } catch {
            // A corrupt row should never block a new publication.
        }
    }
    for (const [id, fingerprints] of active) {
        const matches = snapshots.every(snapshot => fingerprints.get(snapshot.slug) === englishFingerprint(snapshot));
        if (matches && fingerprints.size === snapshots.length) return id;
    }
    return null;
}

export async function publicationProgress(db, id) {
    const publication = await db.prepare('SELECT * FROM article_publications WHERE id = ?')
        .bind(id).first();
    if (!publication) return null;
    const { results } = await db.prepare(`SELECT slug, locale, content_json IS NOT NULL AS complete, error, started_at,
        CASE WHEN locale <> 'en' THEN json_extract(content_json, '$.review_notes') END AS review_notes,
        json_extract(content_json, '$.fallback_locale') AS fallback_locale
        FROM article_publication_items WHERE publication_id = ? ORDER BY slug, locale`).bind(id).all();
    const active = publication.status === 'queued' && publication.lease_until > Date.now() / 1000;
    return { ...publication, active, items: results.map(({ review_notes, fallback_locale, error, ...item }) => {
        const { error: cleaned, errorInfo } = decodeItemError(error);
        return {
            ...item,
            error: cleaned,
            errorInfo,
            fallback: fallback_locale || null,
            processing: active && !item.complete && !errorInfo && !!item.started_at,
            reviewNotes: review_notes ? JSON.parse(review_notes) : [],
        };
    }) };
}

