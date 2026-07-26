import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { appendCartCookie, getCartSession } from '../../_utils/cart-session.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';

export async function onRequestGet({ request, env }) {
    try {
        await ensurePaymentCartSchema(env);
        const session = await getCartSession(request, env);
        const order = await env.DB.prepare(`
            SELECT id, order_number, customer_name, customer_email, customer_phone,
                   shipping_country, shipping_address, postal_code, subtotal,
                   shipping_fee, credit_offset, final_total, payment_status,
                   order_status, fulfillment_status, created_at, updated_at
            FROM orders
            WHERE session_id = ? AND order_status = 'Pending' AND payment_status = 'Pending'
            ORDER BY created_at DESC, id DESC LIMIT 1
        `).bind(session.sessionId).first();

        if (!order) {
            return appendCartCookie(jsonResponse({ success: true, hasPending: false }), session.setCookie);
        }

        const itemsResult = await env.DB.prepare(`
            SELECT spec_id, product_id, product_name, specification, unit_price, quantity
            FROM order_items WHERE order_id = ? ORDER BY id
        `).bind(order.id).all();

        return appendCartCookie(jsonResponse({
            success: true,
            hasPending: true,
            order: {
                orderNumber: order.order_number,
                customerName: order.customer_name,
                customerEmail: order.customer_email,
                customerPhone: order.customer_phone,
                shippingCountry: order.shipping_country,
                shippingAddress: order.shipping_address,
                postalCode: order.postal_code,
                subtotal: order.subtotal,
                shippingFee: order.shipping_fee,
                creditOffset: order.credit_offset,
                finalTotal: order.final_total,
                paymentStatus: order.payment_status,
                orderStatus: order.order_status,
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
        }), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'pending_order_load_failed', error: err.message }));
        return errorResponse('Failed to retrieve pending order.', 500);
    }
}
