/**
 * POST /api/checkout/webhook
 * Handles OxaPay Crypto Payment Gateway callbacks with HMAC-SHA512 verification.
 *
 * SECURITY FIXES:
 * - IDEMPOTENCY: Only updates Pending orders to Paid (prevents replay attacks)
 * - STATE MACHINE: Paid→Shipped is only done via admin fulfillment, not webhook
 * - trackId deduplication: orders with same payment_id won't be re-processed
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { sendEmail, generateUniversalEmailHtml } from '../../_utils/email.js';

export async function onRequestPost({ request, env }) {
    try {
        const rawBodyText = await request.text();
        let payload = {};

        try {
            payload = JSON.parse(rawBodyText);
        } catch {
            const params = new URLSearchParams(rawBodyText);
            for (const [key, value] of params.entries()) {
                payload[key] = value;
            }
        }

        // ---- HMAC-SHA512 Signature Verification ----
        const hmacHeader = request.headers.get('hmac') || request.headers.get('x-oxapay-signature') || payload.hmac;
        const apiSecret = env.OXAPAY_API_KEY || env.OXAPAY_MERCHANT_KEY;

        if (apiSecret && hmacHeader) {
            const encoder = new TextEncoder();
            const keyData = encoder.encode(apiSecret);
            const cryptoKey = await crypto.subtle.importKey(
                'raw', keyData, { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']
            );
            const signatureBuffer = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(rawBodyText));
            const calculatedHmac = Array.from(new Uint8Array(signatureBuffer))
                .map(b => b.toString(16).padStart(2, '0')).join('');

            if (calculatedHmac.toLowerCase() !== hmacHeader.toLowerCase()) {
                console.error('[WEBHOOK] Invalid signature');
                return errorResponse('Invalid signature.', 401);
            }
        } else if (!apiSecret) {
            console.error('[WEBHOOK] API key not configured');
            return errorResponse('Webhook not configured.', 500);
        }

        const orderId = payload.orderId || payload.order_id;
        const trackId = payload.trackId || payload.payment_id || payload.track_id || 'N/A';
        const rawStatus = (payload.status || payload.payment_status || '').toString().toLowerCase();

        if (!orderId) {
            return errorResponse('Missing orderId.', 400);
        }

        // Fetch order
        const order = await env.DB.prepare(
            `SELECT *, rowid FROM orders WHERE order_number = ? LIMIT 1`
        ).bind(orderId.toString()).first();

        const orderRowId = order.rowid || order.id;

        if (!orderRowId) {
            return errorResponse('Order record corrupt.', 500);
        }

        if (!order) {
            return errorResponse('Order not found.', 404);
        }

        // ---- IDEMPOTENCY GUARD ----
        // If this exact payment_id was already processed, skip
        if (trackId !== 'N/A' && order.payment_id === trackId.toString() && order.payment_status !== 'Pending') {
            console.log(`[WEBHOOK] Duplicate callback for ${orderId} (already ${order.payment_status})`);
            return jsonResponse({ success: true, message: 'Already processed.' });
        }

        const isPaid = rawStatus === 'paid' || rawStatus === 'completed' || rawStatus === 'confirmed' || payload.result === 100;

        if (isPaid) {
            // ---- AMOUNT VERIFICATION ----
            const paidAmount = parseFloat(payload.amount || payload.payAmount || payload.pay_amount || 0);
            if (paidAmount > 0 && paidAmount < (order.final_total - 0.10)) {
                console.warn(`[WEBHOOK] Underpayment: ${orderId}, paid $${paidAmount}, expected $${order.final_total}`);

                // STATE MACHINE: Only mark as Underpaid if currently Pending
                await env.DB.prepare(
                    `UPDATE orders SET payment_status = 'Underpaid', payment_id = ? WHERE order_number = ? AND payment_status = 'Pending'`
                ).bind(trackId.toString(), orderId.toString()).run();

                return jsonResponse({ success: true, message: 'Marked as Underpaid.' });
            }

            // ---- STATE MACHINE: Only Pending → Paid ----
            const updateResult = await env.DB.prepare(`
                UPDATE orders
                SET payment_status = 'Paid', payment_id = ?
                WHERE order_number = ? AND payment_status = 'Pending'
            `).bind(trackId.toString(), orderId.toString()).run();

            if (updateResult.meta.changes === 0) {
                console.log(`[WEBHOOK] Order ${orderId} not in Pending state — skipping update`);
                return jsonResponse({ success: true, message: 'Order already processed.' });
            }

            console.log(`[WEBHOOK] Order ${orderId} → Paid`);

            // ---- SEND PAYMENT RECEIPT EMAIL ----
            try {
                const itemsRes = await env.DB.prepare(
                    `SELECT product_name as name, specification as specName, unit_price as price, quantity FROM order_items WHERE order_id = ?`
                ).bind(orderRowId).all();

                const emailHtml = generateUniversalEmailHtml({
                    type: 'PAYMENT_RECEIVED',
                    title: `Payment Received - Order ${order.order_number}`,
                    subTitle: 'We have received your payment. Your order is now being processed.',
                    order: {
                        orderNumber: order.order_number,
                        customerName: order.customer_name,
                        shippingCountry: order.shipping_country,
                        shippingAddress: order.shipping_address,
                        postalCode: order.postal_code,
                        subtotal: order.subtotal,
                        shippingFee: order.shipping_fee,
                        finalTotal: order.final_total
                    },
                    payment: {
                        trackId: trackId.toString(),
                        status: 'Paid',
                        amount: order.final_total
                    },
                    items: itemsRes.results || []
                });

                sendEmail({
                    env,
                    to: order.customer_email,
                    subject: `[PEPMAKE] Payment Receipt - Order ${order.order_number}`,
                    htmlText: emailHtml
                }).catch(e => console.error('[RESEND] Receipt email error:', e));

            } catch (emailErr) {
                console.error('[RESEND] Failed to send receipt email:', emailErr);
            }

            return jsonResponse({
                success: true,
                message: `Order ${orderId} → Paid.`,
                rowsAffected: updateResult.meta.changes,
            });
        }

        // ---- Handle failed/expired payments ----
        if (rawStatus === 'failed' || rawStatus === 'expired') {
            const updateResult = await env.DB.prepare(`
                UPDATE orders
                SET payment_status = 'Failed', payment_id = ?
                WHERE order_number = ? AND payment_status = 'Pending'
            `).bind(trackId.toString(), orderId.toString()).run();

            if (updateResult.meta.changes > 0) {
                console.log(`[WEBHOOK] Order ${orderId} → Failed`);
            }
        }

        return jsonResponse({ success: true, message: 'Webhook processed.' });

    } catch (err) {
        console.error(`[WEBHOOK] Error: ${err.message}`, err.stack);
        return errorResponse('Webhook processing failed.', 500, err.message);
    }
}
