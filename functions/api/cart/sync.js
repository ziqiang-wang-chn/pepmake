import { jsonResponse, errorResponse } from '../../_utils/response.js';

export async function onRequestPatch({ request, env }) {
    try {
        const { sessionId, items, version } = await request.json();

        if (!sessionId || !Array.isArray(items)) {
            return errorResponse('sessionId and items array are required.', 400);
        }

        const existing = await env.DB.prepare(
            `SELECT version, items_json FROM carts WHERE session_id = ? LIMIT 1`
        ).bind(sessionId).first();

        // Optimistic locking: reject stale versions
        if (existing && typeof version === 'number' && version < existing.version) {
            return jsonResponse({
                success: false,
                error: 'VERSION_CONFLICT',
                serverItems: JSON.parse(existing.items_json),
                serverVersion: existing.version,
            });
        }

        const newVersion = (existing?.version || 0) + 1;
        const itemsJson = JSON.stringify(items);

        await env.DB.prepare(`
            INSERT INTO carts (session_id, items_json, version, updated_at)
            VALUES (?, ?, ?, datetime('now'))
            ON CONFLICT(session_id) DO UPDATE SET
                items_json = excluded.items_json,
                version = excluded.version,
                updated_at = excluded.updated_at
        `).bind(sessionId, itemsJson, newVersion).run();

        return jsonResponse({ success: true, version: newVersion });
    } catch (err) {
        console.error(`[CART-SYNC] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to sync cart.', 500, err.message);
    }
}
