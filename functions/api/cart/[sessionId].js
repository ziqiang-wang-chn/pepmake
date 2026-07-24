import { jsonResponse, errorResponse } from '../../_utils/response.js';

export async function onRequestGet({ request, env, params }) {
    try {
        const sessionId = params.sessionId;
        if (!sessionId) return errorResponse('sessionId is required.', 400);

        const cart = await env.DB.prepare(
            `SELECT items_json, version, linked_partner_id, updated_at
             FROM carts WHERE session_id = ? LIMIT 1`
        ).bind(sessionId).first();

        if (!cart) {
            return jsonResponse({ success: true, items: [], version: 0 });
        }

        return jsonResponse({
            success: true,
            items: JSON.parse(cart.items_json),
            version: cart.version,
            linkedPartnerId: cart.linked_partner_id,
            updatedAt: cart.updated_at,
        });
    } catch (err) {
        console.error(`[CART-GET] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load cart.', 500, err.message);
    }
}
