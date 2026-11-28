/**
 * Staff endpoint: reconcile a paid order whose webhook never landed.
 *
 *   POST /api/admin/reconcile-payments
 *   { "orderId": "PM-..." }   → reconcile that single order now
 *   {}                        → sweep up to 20 stale pending orders
 *
 * Admin JWT required. Every lookup goes through the same settlement path the
 * webhook uses, so a manual reconcile cannot create a different order state.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';
import { reconcileOrder, sweepPendingPayments } from '../../_utils/payment-reconcile.js';

export async function onRequestPost(context) {
    const { request, env } = context;
    const auth = await authenticateAdmin(request, env);
    if (!auth.authenticated) return errorResponse(auth.error || 'Unauthorized.', 401);

    let body = {};
    try {
        body = await request.json();
    } catch { /* empty body is valid: run the sweep */ }

    try {
        if (body.orderId) {
            const orderNumber = normalizeOrderNumber(body.orderId);
            if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);
            const order = await env.DB.prepare('SELECT * FROM orders WHERE order_number = ? LIMIT 1')
                .bind(orderNumber).first();
            if (!order) return errorResponse('Order not found.', 404);
            const result = await reconcileOrder(context, env, order, { force: true });
            return jsonResponse({ success: true, orderNumber, result });
        }

        const sweep = await sweepPendingPayments(context, env, {
            limit: 20,
            olderThanMinutes: 10,
            force: true,
        });
        return jsonResponse({ success: true, ...sweep });
    } catch (err) {
        console.error(JSON.stringify({ event: 'admin_reconcile_failed', error: err.message, stack: err.stack }));
        return errorResponse('Reconciliation failed.', 500);
    }
}
