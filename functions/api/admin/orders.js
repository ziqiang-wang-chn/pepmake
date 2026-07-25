/**
 * GET  /api/admin/orders - List all orders with items, attribution, and admin notes
 * POST /api/admin/orders - Fulfill order with tracking OR update admin notes
 *
 * SECURITY: JWT admin auth required for all operations.
 * FIX: N+1 query resolved (batch-loaded items). State machine enforced for fulfillment.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';
import { sendEmail, generateUniversalEmailHtml } from '../../_utils/email.js';

// ---- AUDIT LOGGER ----
function auditLog(action, admin, detail) {
    console.log(`[AUDIT] ${new Date().toISOString()} | ${action} | admin=${admin.role} | ${detail}`);
}

export async function onRequestGet({ request, env }) {
    try {
        // ---- AUTH GUARD ----
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) {
            return errorResponse(auth.error, 401);
        }
        auditLog('ORDERS_LIST', auth, 'Viewed order list');

        const url = new URL(request.url);
        const status = url.searchParams.get('status') || 'all';
        const cursor = parseInt(url.searchParams.get('cursor') || '0', 10);
        const limit = Math.min(100, Math.max(10, parseInt(url.searchParams.get('limit') || '50', 10)));

        // Build query with optional pagination cursor
        let sql;
        let params = [];

        if (status !== 'all') {
            sql = `
                SELECT o.*, p.name as partner_name, p.main_code as partner_main_code
                FROM orders o
                LEFT JOIN partners p ON o.partner_id = p.id
                WHERE o.payment_status = ? AND o.id > ?
                ORDER BY o.id DESC LIMIT ?
            `;
            params = [status, cursor, limit];
        } else {
            sql = `
                SELECT o.*, p.name as partner_name, p.main_code as partner_main_code
                FROM orders o
                LEFT JOIN partners p ON o.partner_id = p.id
                WHERE o.id > ?
                ORDER BY o.id DESC LIMIT ?
            `;
            params = [cursor, limit];
        }

        const ordersRes = await env.DB.prepare(sql).bind(...params).all();
        const orders = ordersRes.results || [];

        // ---- FIX N+1: batch-load all order items at once ----
        if (orders.length > 0) {
            const orderIds = orders.map(o => o.id);
            const placeholders = orderIds.map(() => '?').join(',');
            const allItems = await env.DB.prepare(
                `SELECT order_id, product_name as name, specification as specName, unit_price as price, quantity
                 FROM order_items WHERE order_id IN (${placeholders})`
            ).bind(...orderIds).all();

            const itemsById = {};
            for (const item of allItems.results) {
                if (!itemsById[item.order_id]) itemsById[item.order_id] = [];
                itemsById[item.order_id].push(item);
            }
            for (const order of orders) {
                order.items = itemsById[order.id] || [];
            }
        }

        // Compute next cursor for pagination
        const lastId = orders.length > 0 ? orders[orders.length - 1].id : null;

        return jsonResponse({
            success: true,
            count: orders.length,
            nextCursor: lastId,
            orders
        });

    } catch (err) {
        console.error('[ADMIN-ORDERS] Error:', err.message);
        return errorResponse('Failed to fetch orders.', 500);
    }
}

export async function onRequestPost({ request, env }) {
    try {
        // ---- AUTH GUARD ----
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) {
            return errorResponse(auth.error, 401);
        }

        const body = await request.json();
        const { orderNumber, action, adminNotes, carrier, trackingNumber } = body;

        if (!orderNumber) {
            return errorResponse('Order number is required.', 400);
        }

        // ---- ACTION 1: Update Admin Notes ----
        if (action === 'update_notes') {
            await env.DB.prepare(`
                UPDATE orders SET admin_notes = ? WHERE order_number = ?
            `).bind((adminNotes || '').trim(), orderNumber).run();

            auditLog('ORDERS_NOTES', auth, `Updated notes for ${orderNumber}`);

            return jsonResponse({
                success: true,
                orderNumber,
                adminNotes: (adminNotes || '').trim(),
                message: 'Internal notes updated.'
            });
        }

        // ---- ACTION 2: Fulfill Order (state machine enforced) ----
        if (!carrier || !trackingNumber) {
            return errorResponse('Carrier and tracking number are required.', 400);
        }

        // Fetch target order
        const order = await env.DB.prepare(
            `SELECT * FROM orders WHERE order_number = ? LIMIT 1`
        ).bind(orderNumber).first();

        if (!order) {
            return errorResponse('Order not found.', 404);
        }

        // Only confirmed, paid orders can move into fulfillment.
        if (order.payment_status !== 'Paid' || order.order_status !== 'Confirmed') {
            return errorResponse(
                `Order must be confirmed and paid before shipping. Current status: "${order.order_status}/${order.payment_status}".`,
                400
            );
        }

        // Update with state machine guard
        const updateResult = await env.DB.prepare(`
            UPDATE orders
            SET fulfillment_status = 'Shipped', carrier = ?, tracking_number = ?, updated_at = datetime('now')
            WHERE order_number = ? AND order_status = 'Confirmed' AND payment_status = 'Paid'
        `).bind(carrier.trim(), trackingNumber.trim(), orderNumber).run();

        if (updateResult.meta.changes === 0) {
            return errorResponse('Order status changed. Refresh and try again.', 409);
        }

        auditLog('ORDERS_FULFILL', auth, `Shipped ${orderNumber} via ${carrier} tracking=${trackingNumber}`);

        // Send shipment notification email
        try {
            const itemsRes = await env.DB.prepare(
                `SELECT product_name as name, specification as specName, unit_price as price, quantity FROM order_items WHERE order_id = ?`
            ).bind(order.id).all();

            const trackingUrl = carrier.toLowerCase().includes('fedex')
                ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(trackingNumber)}`
                : carrier.toLowerCase().includes('dhl')
                ? `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(trackingNumber)}`
                : `https://parcelsapp.com/en/tracking/${encodeURIComponent(trackingNumber)}`;

            const emailHtml = generateUniversalEmailHtml({
                type: 'ORDER_SHIPPED',
                title: `Parcel Shipped - Order ${order.order_number}`,
                subTitle: `Your order has been packed and handed to ${carrier}.`,
                order: {
                    orderNumber: order.order_number,
                    customerName: order.customer_name,
                    shippingCountry: order.shipping_country,
                    shippingAddress: order.shipping_address,
                    postalCode: order.postal_code,
                    finalTotal: order.final_total
                },
                items: itemsRes.results || [],
                actionUrl: trackingUrl,
                actionText: `Track Delivery (${carrier})`,
                contentBody: `
                    <div style="background: #1e293b; border-left: 3px solid #10b981; padding: 12px 15px; border-radius: 6px; margin-bottom: 20px;">
                        <p style="margin: 0; color: #f8fafc; font-size: 14px;"><strong>Carrier:</strong> ${carrier}</p>
                        <p style="margin: 4px 0 0 0; color: #10b981; font-size: 14px;"><strong>Tracking:</strong> ${trackingNumber}</p>
                    </div>
                `
            });

            sendEmail({
                env,
                to: order.customer_email,
                subject: `[PEPMAKE] Parcel Dispatched - Order ${order.order_number}`,
                htmlText: emailHtml
            }).catch(e => console.error('[RESEND] Shipment email error:', e));

        } catch (emailErr) {
            console.error('[RESEND] Failed to send shipment email:', emailErr);
        }

        return jsonResponse({
            success: true,
            orderNumber,
            carrier: carrier.trim(),
            trackingNumber: trackingNumber.trim(),
            message: `Order ${orderNumber} shipped via ${carrier}.`
        });

    } catch (err) {
        console.error('[ADMIN-ORDERS] Error:', err.message);
        return errorResponse('Failed to process order operation.', 500);
    }
}
