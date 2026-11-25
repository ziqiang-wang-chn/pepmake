/**
 * Admin read-only inbox for customer messages.
 * GET /api/admin/messages?type=all|contact|custom&limit=100
 *
 * Read-only by design: this endpoint has no POST/PUT/PATCH/DELETE handler, so
 * staff can review contact_messages and custom_inquiries without being able to
 * modify or delete them from the dashboard.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';

function clampLimit(raw) {
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n)) return 100;
    return Math.min(200, Math.max(1, n));
}

export async function onRequestGet({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const url = new URL(request.url);
        const type = (url.searchParams.get('type') || 'all').toLowerCase();
        const limit = clampLimit(url.searchParams.get('limit'));

        const result = { success: true };

        if (type === 'all' || type === 'contact') {
            const rows = await env.DB.prepare(`
                SELECT id, message_id, name, email, channel, handle, message, status, created_at
                FROM contact_messages
                ORDER BY created_at DESC, id DESC
                LIMIT ?
            `).bind(limit).all();
            result.messages = rows.results || [];
        }

        if (type === 'all' || type === 'custom') {
            const rows = await env.DB.prepare(`
                SELECT id, inquiry_id, name, email, specifications, file_name, file_key, file_url,
                       file_size, status, created_at
                FROM custom_inquiries
                ORDER BY created_at DESC, id DESC
                LIMIT ?
            `).bind(limit).all();
            result.inquiries = rows.results || [];
        }

        return jsonResponse(result, 200, env);
    } catch (err) {
        console.error(`[ADMIN-MESSAGES] GET Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load messages.', 500, err.message, env);
    }
}

// Explicitly reject any write attempt so the inbox stays read-only.
export async function onRequestPost() {
    return errorResponse('This inbox is read-only.', 405);
}
