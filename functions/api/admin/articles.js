/**
 * GET  /api/admin/articles - List all articles (including draft/unpublished)
 * Writes are handled by the article publication workflow at /api/pepadm.
 *
 * Cloudflare Worker Admin API for D1 Articles CMS Management
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';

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
    if (!auth.authenticated) return errorResponse(auth.error || 'Unauthorized Admin Access', 401);
    return errorResponse('Use the article editor to publish or manage articles', 405);
}
