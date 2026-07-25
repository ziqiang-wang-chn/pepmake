import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyToken } from '../../_utils/crypto.js';
import { getCartSession, isSameOriginRequest } from '../../_utils/cart-session.js';

export async function onRequestPost({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);

        const authHeader = request.headers.get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) return errorResponse('Authentication required.', 401);
        if (!env.JWT_SECRET) return errorResponse('Authentication is not configured.', 503);

        const payload = await verifyToken(authHeader.slice(7), env.JWT_SECRET);
        if (!payload?.partnerId) return errorResponse('Invalid or expired token.', 401);

        const session = await getCartSession(request, env);
        await env.DB.prepare(
            `UPDATE carts SET linked_partner_id = ?, updated_at = datetime('now') WHERE session_id = ?`
        ).bind(payload.partnerId, session.sessionId).run();

        return jsonResponse({ success: true, linkedPartnerId: payload.partnerId });
    } catch (err) {
        console.error(JSON.stringify({ event: 'cart_link_failed', error: err.message }));
        return errorResponse('Failed to link cart.', 500);
    }
}
