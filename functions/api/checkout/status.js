import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { getAuthorizedOrder } from '../../_utils/order-access.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

export async function onRequestGet({ request, env }) {
    try {
        const orderNumber = normalizeOrderNumber(new URL(request.url).searchParams.get('orderId'));
        if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);

        const access = await getAuthorizedOrder(request, env, orderNumber);
        if (!access.order || !access.authorized) return errorResponse('Order not found.', 404);
        const order = access.order;

        const itemsResult = await env.DB.prepare(`
            SELECT spec_id, product_id, product_name, specification, unit_price, quantity
            FROM order_items WHERE order_id = ? ORDER BY id
        `).bind(order.id).all();

        return jsonResponse({
            success: true,
            order: {
                orderNumber: order.order_number,
                customerName: order.customer_name,
                customerEmail: order.customer_email,
                customerPhone: order.customer_phone,
                paymentStatus: order.payment_status,
                paymentMethod: order.payment_method || 'OxaPay',
                orderStatus: order.order_status,
                fulfillmentStatus: order.fulfillment_status,
                finalTotal: Number(order.final_total),
                shippingCountry: order.shipping_country,
                shippingAddress: order.shipping_address,
                postalCode: order.postal_code,
                subtotal: Number(order.subtotal),
                shippingFee: Number(order.shipping_fee),
                createdAt: order.created_at,
                items: (itemsResult.results || []).map(item => ({
                    specId: item.spec_id,
                    spec_id: item.spec_id,
                    id: item.product_id,
                    name: item.product_name,
                    spec: item.specification,
                    price: Number(item.unit_price),
                    qty: Number(item.quantity),
                })),
            },
        });
    } catch (err) {
        console.error(JSON.stringify({ event: 'order_status_failed', error: err.message }));
        return errorResponse('Failed to retrieve order status.', 500);
    }
}
