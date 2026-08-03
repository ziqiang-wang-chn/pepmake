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

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const slug = url.searchParams.get('slug');
        const category = url.searchParams.get('category');
        const related = url.searchParams.get('related');
        const limit = Math.min(parseInt(url.searchParams.get('limit') || '100', 10), 100);

        if (!env.DB) {
            return errorResponse('Database binding missing', 500);
        }

        // 1. Single Article Detail View by Slug
        if (slug) {
            const article = await env.DB.prepare(
                `SELECT id, slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, views_count, related_products, faq_json
                 FROM articles 
                 WHERE slug = ? AND is_published = 1 
                 LIMIT 1`
            ).bind(slug).first();

            if (!article) {
                return errorResponse('Article not found', 404);
            }

            // Increment views count asynchronously
            env.DB.prepare(`UPDATE articles SET views_count = views_count + 1 WHERE id = ?`).bind(article.id).run().catch(() => {});

            // Parse comma-separated tags into array
            const formattedArticle = {
                ...article,
                tags: article.tags ? article.tags.split(',').map(t => t.trim()) : []
            };

            return jsonResponse({
                success: true,
                article: formattedArticle
            });
        }

        // 2. Article Catalog List View
        let query = `SELECT id, slug, title, excerpt, category, author, author_role, published_at, read_time, tags, cover_image, views_count, related_products, faq_json
                     FROM articles 
                     WHERE is_published = 1`;
        const params = [];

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
