import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyToken } from '../../_utils/crypto.js';

export async function onRequestPost({ request, env }) {
    try {
        const authHeader = request.headers.get('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return errorResponse('Authentication required.', 401);
        }

        const token = authHeader.slice(7);
        const jwtSecret = env.JWT_SECRET || env.ADMIN_JWT_SECRET || 'pepmake-super-secret-jwt-key-2026';
        const payload = await verifyToken(token, jwtSecret);

        if (!payload || !payload.partnerId) {
            return errorResponse('Invalid or expired token.', 401);
        }

        const { sessionId } = await request.json();
        if (!sessionId) return errorResponse('sessionId is required.', 400);

        await env.DB.prepare(
            `UPDATE carts SET linked_partner_id = ? WHERE session_id = ?`
        ).bind(payload.partnerId, sessionId).run();

        return jsonResponse({ success: true, linkedPartnerId: payload.partnerId });
    } catch (err) {
        console.error(`[CART-LINK] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to link cart.', 500, err.message);
    }
}
