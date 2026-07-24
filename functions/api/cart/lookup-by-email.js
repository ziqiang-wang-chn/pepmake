import { jsonResponse, errorResponse } from '../../_utils/response.js';

export async function onRequestPost({ request, env }) {
    try {
        const { email } = await request.json();
        if (!email) return errorResponse('Email is required.', 400);

        const alias = await env.DB.prepare(
            `SELECT session_id FROM cart_aliases WHERE email = ? ORDER BY created_at DESC LIMIT 1`
        ).bind(email.toLowerCase().trim()).first();

        if (!alias) {
            return jsonResponse({ success: false, error: 'No cart found for this email.' });
        }

        const cart = await env.DB.prepare(
            `SELECT items_json, version, updated_at FROM carts WHERE session_id = ? LIMIT 1`
        ).bind(alias.session_id).first();

        return jsonResponse({
            success: true,
            sessionId: alias.session_id,
            items: cart ? JSON.parse(cart.items_json) : [],
            version: cart?.version || 0,
        });
    } catch (err) {
        console.error(`[CART-LOOKUP] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to lookup cart.', 500, err.message);
    }
}
