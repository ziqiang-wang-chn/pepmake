import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { getCartSession, isSameOriginRequest } from '../../_utils/cart-session.js';
import { loadCart, replaceCartItems } from '../../_utils/cart.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

function orderPayload(order, items) {
    return {
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerEmail: order.customer_email,
        customerPhone: order.customer_phone,
        shippingCountry: order.shipping_country,
        shippingAddress: order.shipping_address,
        postalCode: order.postal_code,
        finalTotal: Number(order.final_total),
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        items,
    };
}

export async function onRequestPost({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        const { orderId } = await request.json();
        const orderNumber = normalizeOrderNumber(orderId);
        if (!isValidOrderNumber(orderNumber)) return errorResponse('Invalid order ID.', 400);

        const session = await getCartSession(request, env);
        const order = await env.DB.prepare(`
            SELECT * FROM orders
            WHERE order_number = ? AND session_id = ? AND order_status = 'Pending' AND payment_status = 'Pending'
            LIMIT 1
        `).bind(orderNumber, session.sessionId).first();
        if (!order) return errorResponse('Pending order not found.', 404);

        const itemResult = await env.DB.prepare(`
            SELECT spec_id, product_id, product_name, specification, unit_price, quantity
            FROM order_items WHERE order_id = ? ORDER BY id
        `).bind(order.id).all();
        const orderItems = (itemResult.results || []).map(item => ({
            specId: item.spec_id,
            spec_id: item.spec_id,
            id: item.product_id,
            name: item.product_name,
            spec: item.specification,
            price: Number(item.unit_price),
            qty: Number(item.quantity),
        }));

        const alreadyMerged = await env.DB.prepare(`
            SELECT 1 AS merged FROM order_cart_merges
            WHERE order_id = ? AND cart_session_id = ? LIMIT 1
        `).bind(order.id, session.sessionId).first();

        let cart = await loadCart(env, session.sessionId);
        if (!alreadyMerged) {
            const quantities = new Map();
            for (const item of [...cart.items, ...orderItems]) {
                const specId = Number(item.specId || item.spec_id);
                quantities.set(specId, (quantities.get(specId) || 0) + Number(item.qty || 0));
            }
            const merged = Array.from(quantities, ([specId, qty]) => ({ specId, qty: Math.min(999, qty) }));
            const result = await replaceCartItems(env, session.sessionId, merged, cart.version);
            if (result.conflict) return errorResponse('Cart changed in another tab. Please try again.', 409);
            if (!result.valid) return errorResponse(result.error, 400);
            cart = result.cart;
            await env.DB.prepare(`
                INSERT OR IGNORE INTO order_cart_merges (order_id, cart_session_id, merged_at)
                VALUES (?, ?, datetime('now'))
            `).bind(order.id, session.sessionId).run();
        }

        return jsonResponse({ success: true, cart, order: orderPayload(order, orderItems) });
    } catch (err) {
        console.error(JSON.stringify({ event: 'order_resume_failed', error: err.message }));
        return errorResponse('Failed to resume order.', 500);
    }
}
