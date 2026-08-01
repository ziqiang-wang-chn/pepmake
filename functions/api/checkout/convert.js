import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { isSameOriginRequest } from '../../_utils/cart-session.js';

export async function onRequestPost({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        const { recoveryToken, orderNumber } = await request.json();

        if (!recoveryToken || !orderNumber) {
            return errorResponse('recoveryToken and orderNumber are required.', 400);
        }

        await env.DB.prepare(`
            UPDATE abandoned_checkouts
            SET status = 'converted', order_number = ?, updated_at = datetime('now')
            WHERE recovery_token = ?
        `).bind(orderNumber, recoveryToken).run();

        return jsonResponse({ success: true });
    } catch (err) {
        console.error(`[CONVERT] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to convert checkout.', 500, err.message);
    }
}
