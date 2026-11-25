/**
 * GET  /api/admin/articles - List all articles (including draft/unpublished)
 * POST /api/admin/articles - Create, Update, Delete, or Toggle Publish status of articles
 *
 * Cloudflare Worker Admin API for D1 Articles CMS Management
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';
import { articleImageUrl, DEFAULT_ARTICLE_COVER, hasNonR2ArticleImages, isArticleR2Image } from '../../../src/data/articleImages.js';

export async function onRequestGet({ request, env }) {
    const auth = await authenticateAdmin(request, env);
    if (!auth.authenticated) {
        return errorResponse(auth.error || 'Unauthorized Admin Access', 401);
    }

    try {
        const { results } = await env.DB.prepare(
            `SELECT id, slug, title, excerpt, category, author, author_role, published_at, read_time, tags, cover_image, is_published, views_count, created_at
             FROM articles 
             ORDER BY id DESC`
        ).all();

        return jsonResponse({
            success: true,
            articles: results || []
        });
    } catch (err) {
        console.error('[Admin GET Articles Error]:', err);
        return errorResponse(`Failed to query articles: ${err.message}`, 500);
    }
}

export async function onRequestPost({ request, env }) {
    const auth = await authenticateAdmin(request, env);
    if (!auth.authenticated) {
        return errorResponse(auth.error || 'Unauthorized Admin Access', 401);
    }

    try {
        const body = await request.json();
        const { action, id, slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, is_published } = body;

        // ACTION 1: DELETE ARTICLE
        if (action === 'delete') {
            if (!id) return errorResponse('Article ID required for deletion', 400);
            await env.DB.prepare(`DELETE FROM articles WHERE id = ?`).bind(id).run();
            return jsonResponse({ success: true, message: 'Article deleted successfully' });
        }

        // ACTION 2: TOGGLE PUBLISH STATUS
        if (action === 'toggle_publish') {
            if (!id) return errorResponse('Article ID required', 400);
            await env.DB.prepare(`UPDATE articles SET is_published = NOT is_published WHERE id = ?`).bind(id).run();
            return jsonResponse({ success: true, message: 'Article status updated' });
        }

        // ACTION 3: CREATE OR UPDATE ARTICLE
        if (!title || typeof content !== 'string' || !content.trim()) {
            return errorResponse('Title and Markdown content are required', 400);
        }
        const cover = typeof cover_image === 'string' && cover_image.trim()
            ? articleImageUrl(cover_image.trim()) : DEFAULT_ARTICLE_COVER;
        if (!isArticleR2Image(cover) || hasNonR2ArticleImages(content)) {
            return errorResponse('Use /r2/ paths for the cover and Markdown images', 400);
        }

        const generatedSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        if (id) {
            // Update existing article
            await env.DB.prepare(
                `UPDATE articles 
                 SET slug = ?, title = ?, excerpt = ?, content = ?, category = ?, author = ?, author_role = ?, published_at = ?, read_time = ?, tags = ?, cover_image = ?, is_published = ?
                 WHERE id = ?`
            ).bind(
                generatedSlug,
                title,
                excerpt || title,
                content,
                category || 'Peptide Science',
                author || 'PEPMAKE Researcher',
                author_role || 'Biochemist',
                published_at || new Date().toISOString().split('T')[0],
                read_time || '5 min read',
                tags || 'Peptide, Research',
                cover,
                is_published !== undefined ? (is_published ? 1 : 0) : 1,
                id
            ).run();

            return jsonResponse({ success: true, message: 'Article updated successfully' });
        } else {
            // Insert new article
            await env.DB.prepare(
                `INSERT INTO articles (slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, is_published)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
                generatedSlug,
                title,
                excerpt || title,
                content,
                category || 'Peptide Science',
                author || 'PEPMAKE Researcher',
                author_role || 'Biochemist',
                published_at || new Date().toISOString().split('T')[0],
                read_time || '5 min read',
                tags || 'Peptide, Research',
                cover,
                is_published !== undefined ? (is_published ? 1 : 0) : 1
            ).run();

            return jsonResponse({ success: true, message: 'Article published to D1 database successfully' });
        }

    } catch (err) {
        console.error('[Admin POST Articles Error]:', err);
        return errorResponse(`Failed to save article: ${err.message}`, 500);
    }
}
