/**
 * POST /api/partner/logout
 * Deletes the partner's session token from D1.
 */

import { jsonResponse } from '../../_utils/response.js';

export async function onRequestPost({ request, env }) {
    try {
        const authHeader = request.headers.get('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.slice(7);
            await env.DB.prepare(`DELETE FROM partner_sessions WHERE token = ?`).bind(token).run();
        }
        return jsonResponse({ success: true });
    } catch (err) {
        console.error(`[LOGOUT] Error: ${err.message}`, err.stack);
        return jsonResponse({ success: true }); // Always succeed — session removal is best-effort
    }
}
