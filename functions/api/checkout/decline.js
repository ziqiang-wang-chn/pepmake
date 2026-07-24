/**
 * POST /api/checkout/decline
 * Marks a pending order as 'Declined' (customer chose not to pay).
 * Only allows declining orders in 'Pending' status.
 */

export async function onRequestPost({ request, env }) {
    try {
        const body = await request.json();
        const orderNumber = (body.orderId || body.orderNumber || '').trim();

        if (!orderNumber || !/^PM-/.test(orderNumber)) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Invalid order ID.'
            }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        // Only decline if currently Pending (state machine guard)
        const result = await env.DB.prepare(`
            UPDATE orders
            SET payment_status = 'Declined'
            WHERE order_number = ? AND payment_status = 'Pending'
        `).bind(orderNumber).run();

        if (result.meta.changes === 0) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Order not found or already processed.',
                orderNumber
            }), { status: 409, headers: { 'Content-Type': 'application/json' } });
        }

        console.log(`[DECLINE] Order ${orderNumber} → Declined`);

        return new Response(JSON.stringify({
            success: true,
            message: `Order ${orderNumber} has been cancelled.`,
            orderNumber
        }), { headers: { 'Content-Type': 'application/json' } });

    } catch (err) {
        console.error(`[DECLINE] Error: ${err.message}`, err.stack);
        return new Response(JSON.stringify({
            success: false,
            error: 'Failed to cancel order.'
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
