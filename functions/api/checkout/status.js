/**
 * GET /api/checkout/status?orderId=PM-XXXXXX
 * Returns order status, shipping info, and line items for the payment return flow.
 * No auth required — only returns non-sensitive fields.
 */

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const orderNumber = (url.searchParams.get('orderId') || '').trim();

        if (!orderNumber || !/^PM-/.test(orderNumber)) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Invalid order ID.'
            }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        // Use rowid as id fallback — D1/SQLite auto-generates rowid
        const order = await env.DB.prepare(`
            SELECT rowid as id, order_number, customer_name, customer_email, customer_phone,
                   payment_status, final_total,
                   shipping_country, shipping_address, postal_code,
                   subtotal, shipping_fee, created_at
            FROM orders WHERE order_number = ? LIMIT 1
        `).bind(orderNumber).first();

        if (!order) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Order not found.'
            }), { status: 404, headers: { 'Content-Type': 'application/json' } });
        }

        // Get order items — wrapped in try/catch so order status returns even if items fail
        let items = [];
        try {
            if (order.id) {
                const itemsRes = await env.DB.prepare(`
                    SELECT spec_id, product_id, product_name as name, specification, unit_price as price, quantity
                    FROM order_items WHERE order_id = ?
                `).bind(order.id).all();
                if (itemsRes && itemsRes.results) {
                    items = itemsRes.results.map(item => ({
                        specId: item.spec_id || 0,
                        id: item.product_id || item.name || '',
                        name: item.name || '',
                        spec: item.specification || '',
                        price: item.price || 0,
                        qty: item.quantity || 0
                    }));
                }
            }
        } catch (itemsErr) {
            console.error('[STATUS] Items query error (non-fatal):', itemsErr.message);
        }

        return new Response(JSON.stringify({
            success: true,
            order: {
                orderNumber: order.order_number,
                customerName: order.customer_name,
                customerEmail: order.customer_email,
                customerPhone: order.customer_phone,
                paymentStatus: order.payment_status,
                finalTotal: order.final_total,
                shippingCountry: order.shipping_country,
                shippingAddress: order.shipping_address,
                postalCode: order.postal_code,
                subtotal: order.subtotal,
                shippingFee: order.shipping_fee,
                createdAt: order.created_at,
                items: items
            }
        }), { headers: { 'Content-Type': 'application/json' } });

    } catch (err) {
        console.error('[STATUS] Error:', err.message);
        return new Response(JSON.stringify({
            success: false,
            error: 'Failed to retrieve order status.'
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
