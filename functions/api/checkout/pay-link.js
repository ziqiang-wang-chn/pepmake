import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { isSameOriginRequest } from '../../_utils/cart-session.js';
import { generateSalt } from '../../_utils/crypto.js';
import { getAuthorizedOrder } from '../../_utils/order-access.js';
import { createOxaPayment } from '../../_utils/oxapay.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

export async function onRequestGet({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);

        const url = new URL(request.url);
        const orderNumber = normalizeOrderNumber(url.searchParams.get('orderId'));
        if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);

        const access = await getAuthorizedOrder(request, env, orderNumber);
        if (!access.order || !access.authorized) return errorResponse('Order not found.', 404);
        const order = access.order;

        if (order.payment_status === 'Paid' || order.order_status === 'Confirmed') {
            return jsonResponse({ success: true, isPaid: true, orderNumber, paymentStatus: 'Paid' });
        }
        // Manual payment orders should not generate OxaPay links
        if (order.payment_method && order.payment_method !== 'OxaPay') {
            return jsonResponse({ success: true, isPaid: false, paymentMethod: order.payment_method, redirectToManual: true, orderNumber, finalTotal: Number(order.final_total) });
        }
        if (order.order_status !== 'Pending') return errorResponse('Order can no longer be paid.', 409);

        // Always issue a FRESH OxaPay link for a pending order. A stored pay_link
        // may already be closed (OxaPay voids the previous link for an order when a
        // new session is created, or it expires) — returning it would send the
        // customer to a dead "payment closed" page. A new session guarantees a
        // working payment page; any stale link simply becomes invalid.
        const accessToken = url.searchParams.get('accessToken') || generateSalt(32);
        const payment = await createOxaPayment({
            request,
            env,
            order,
            accessToken,
            description: `Order ${order.order_number} - PEPMAKE (Retry)`,
        });
        if (!payment.success) return errorResponse(payment.error, 502);

        return jsonResponse({
            success: true,
            isPaid: false,
            orderNumber,
            finalTotal: Number(order.final_total),
            payLink: payment.payLink,
        });
    } catch (err) {
        console.error(JSON.stringify({ event: 'pay_link_failed', error: err.message }));
        return errorResponse('Failed to retrieve payment link.', 500);
    }
}
