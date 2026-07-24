/**
 * GET /api/checkout/pending?sessionId=xxx
 * Checks for any unpaid (Pending) orders for this session.
 * Used when a customer returns to the site.
 */

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const sessionId = (url.searchParams.get('sessionId') || '').trim();

        if (!sessionId) {
            return new Response(JSON.stringify({ success: false, hasPending: false }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const order = await env.DB.prepare(`
            SELECT rowid as id, order_number, customer_name, customer_email, customer_phone,
                   shipping_country, shipping_address, postal_code,
                   subtotal, shipping_fee, final_total, created_at
            FROM orders
            WHERE session_id = ? AND payment_status = 'Pending'
            ORDER BY created_at DESC LIMIT 1
        `).bind(sessionId).first();

        if (!order) {
            return new Response(JSON.stringify({ success: true, hasPending: false }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Fetch order items — wrapped in try/catch so order info returns even if items fail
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
                        id: item.name || '',
                        name: item.name || '',
                        spec: item.specification || '',
                        price: item.price || 0,
                        qty: item.quantity || 0
                    }));
                }
            }
        } catch (itemsErr) {
            console.error('[PENDING] Items query error (non-fatal):', itemsErr.message);
        }

        return new Response(JSON.stringify({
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
                finalTotal: order.final_total,
                createdAt: order.created_at,
                items: items
            }
        }), { headers: { 'Content-Type': 'application/json' } });

    } catch (err) {
        console.error('[PENDING] Error:', err.message);
        return new Response(JSON.stringify({ success: false, hasPending: false }), {
            status: 500, headers: { 'Content-Type': 'application/json' }
        });
    }
}
