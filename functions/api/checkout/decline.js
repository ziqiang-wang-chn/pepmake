import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { isSameOriginRequest } from '../../_utils/cart-session.js';
import { getAuthorizedOrder } from '../../_utils/order-access.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

export async function onRequestPost({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        const body = await request.json();
        const orderNumber = normalizeOrderNumber(body.orderId || body.orderNumber);
        if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);

        const access = await getAuthorizedOrder(request, env, orderNumber);
        if (!access.order || !access.authorized) return errorResponse('Order not found.', 404);

        const results = await env.DB.batch([
            env.DB.prepare(`
                UPDATE orders
                SET order_status = 'Abandoned', payment_status = 'Expired',
                    payment_access_token_hash = NULL, payment_access_token_expires_at = NULL,
                    abandoned_at = datetime('now'), updated_at = datetime('now')
                WHERE id = ? AND order_status = 'Pending'
            `).bind(access.order.id),
            env.DB.prepare(`
                UPDATE payment_attempts SET status = 'Cancelled', updated_at = datetime('now')
                WHERE order_id = ? AND status = 'Pending'
            `).bind(access.order.id),
            env.DB.prepare(`DELETE FROM partner_deductions WHERE order_id = ?`).bind(orderNumber),
        ]);

        if (!results[0]?.meta?.changes) return errorResponse('Order is no longer pending.', 409);
        return jsonResponse({ success: true, orderNumber, orderStatus: 'Abandoned' });
    } catch (err) {
        console.error(JSON.stringify({ event: 'order_abandon_failed', error: err.message }));
        return errorResponse('Failed to abandon order.', 500);
    }
}
