import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { generateSalt } from '../../_utils/crypto.js';
import { getAuthorizedOrder } from '../../_utils/order-access.js';
import { createOxaPayment } from '../../_utils/oxapay.js';

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const orderNumber = (url.searchParams.get('orderId') || '').trim();
        if (!/^PM-[A-F0-9]{8}$/.test(orderNumber)) return errorResponse('Invalid order ID.', 400);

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

        if (order.pay_link && order.payment_status === 'Pending') {
            return jsonResponse({
                success: true,
                isPaid: false,
                orderNumber,
                finalTotal: Number(order.final_total),
                payLink: order.pay_link,
            });
        }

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
