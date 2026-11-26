/**
 * GET /api/articles
 * Optional Query Params:
 *  - slug: Retrieve a specific article by slug
 *  - category: Filter articles by category
 *  - limit: Max number of articles to return (default 20)
 *
 * Cloudflare Worker / D1 Database Endpoint for Published Markdown Articles
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { articleLocales } from '../../_utils/article-locales.js';

const localizedSummaryFields = ['title', 'excerpt', 'cover_alt', 'search_description', 'seo_title', 'seo_keywords'];

export async function onRequestGet({ request, env, waitUntil }) {
    try {
        const url = new URL(request.url);
        const slug = url.searchParams.get('slug');
        const locale = url.searchParams.get('locale') || 'en';
        if (!articleLocales.includes(locale)) return errorResponse('Unsupported article locale', 400);
        const category = url.searchParams.get('category');
        const related = url.searchParams.get('related');
        const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get('limit'), 10) || 100));

        if (!env.DB) {
            return errorResponse('Database binding missing', 500);
        }

        // 1. Single Article Detail View by Slug
        if (slug) {
            const article = await env.DB.prepare(
                `SELECT id, slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, views_count, related_products, faq_json, cover_alt, search_description, seo_title, seo_keywords, indexable,
                    (SELECT content_json FROM article_translations WHERE article_id = articles.id AND locale = ?) AS translation,
                    (SELECT json_group_array(locale) FROM article_translations WHERE article_id = articles.id) AS translated_locales
                 FROM articles 
                 WHERE (slug = ? OR id = (SELECT article_id FROM article_slug_aliases WHERE slug = ?)) AND is_published = 1
                 LIMIT 1`
            ).bind(locale, slug, slug).first();

            if (!article) {
                return errorResponse('Article not found', 404);
            }
            const { translation, translated_locales, ...english } = article;
            if (locale !== 'en' && !translation) return errorResponse('Article translation not published', 404);
            const { review_notes, ...localized } = translation ? JSON.parse(translation) : {};
            const versions = ['en', ...JSON.parse(translated_locales)];

            // Increment views count asynchronously
            const increment = env.DB.prepare(`UPDATE articles SET views_count = COALESCE(views_count, 0) + 1 WHERE id = ?`).bind(article.id).run().catch(() => {});
            waitUntil?.(increment);

            // Parse comma-separated tags into array
            const formattedArticle = {
                ...english,
                ...localized,
                tags: article.tags ? article.tags.split(',').map(t => t.trim()) : []
            };

            return jsonResponse({
                success: true,
                article: { ...formattedArticle, versions }
            });
        }

        // 2. Article Catalog List View
        const localized = locale !== 'en';
        const projection = localizedSummaryFields.map(field =>
            localized ? `json_extract(translation.content_json, '$.${field}') AS ${field}` : `articles.${field}`).join(', ');
        let query = `SELECT id, slug, ${projection}, category, author, author_role, published_at, read_time, tags, cover_image, views_count, related_products,
                            ${localized ? "json_extract(translation.content_json, '$.faq_json')" : 'articles.faq_json'} AS faq_json,
                            indexable, (SELECT json_group_array(alias.slug) FROM article_slug_aliases alias WHERE alias.article_id = articles.id) AS legacy_slugs
                     FROM articles
                     ${localized ? 'JOIN article_translations AS translation ON translation.article_id = articles.id AND translation.locale = ?' : ''}
                     WHERE is_published = 1`;
        const params = localized ? [locale] : [];

        if (category && category !== 'All') {
            query += ` AND category = ?`;
            params.push(category);
        }
        if (related) {
            query += ` AND related_products LIKE ?`;
            params.push(`%${related}%`);
        }

        query += ` ORDER BY created_at DESC LIMIT ?`;
        params.push(limit);

        const { results } = await env.DB.prepare(query).bind(...params).all();

        const articles = (results || []).map(art => ({
            ...art,
            legacy_slugs: JSON.parse(art.legacy_slugs),
            tags: art.tags ? art.tags.split(',').map(t => t.trim()) : []
        }));

        return jsonResponse({
            success: true,
            articles
        });

    } catch (err) {
        console.error('[API Articles Error]:', err);
        return errorResponse(`Failed to fetch articles: ${err.message}`, 500);
    }
}
