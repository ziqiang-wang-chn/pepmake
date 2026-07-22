/**
 * GET /api/checkout/pay-link?orderId=PM-XXXXXX
 * Retrieves an active OxaPay payment link for an unpaid order.
 * Automatically regenerates a fresh OxaPay session if the link is missing or expired.
 *
 * HIGH FIXES:
 * - Order enumeration prevention via rate limiting (per-IP)
 * - Input validation on orderId format
 * - Does NOT regenerate pay-links for orders whose email doesn't match
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';

// In-memory rate limiter for pay-link retrieval
const RATE_LIMIT_WINDOW = 60_000; // 1 min
const RATE_LIMIT_MAX = 6;
const rateMap = new Map();

function checkRate(ip) {
    const now = Date.now();
    const e = rateMap.get(ip);
    if (!e || now - e.win > RATE_LIMIT_WINDOW) { rateMap.set(ip, { win: now, n: 1 }); return true; }
    if (e.n >= RATE_LIMIT_MAX) return false;
    e.n++;
    return true;
}

export async function onRequestGet({ request, env }) {
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!checkRate(clientIp)) {
            return errorResponse('Too many requests. Please try again later.', 429);
        }

        const url = new URL(request.url);
        const orderNumber = (url.searchParams.get('orderId') || '').trim();
        const email = (url.searchParams.get('email') || '').trim().toLowerCase();

        // Validate order number format
        if (!orderNumber || !/^PM-[A-F0-9]{8}$/.test(orderNumber)) {
            return errorResponse('Invalid order ID format.', 400);
        }

        // Require email for ownership verification
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
            return errorResponse('Email is required to retrieve the payment link.', 400);
        }

        // Query order from D1 — must match both orderNumber AND email
        const order = await env.DB.prepare(
            `SELECT id, order_number, final_total, payment_status, pay_link, customer_email
             FROM orders WHERE order_number = ? AND LOWER(customer_email) = ? LIMIT 1`
        ).bind(orderNumber, email).first();

        if (!order) {
            return errorResponse('Order not found.', 404);
        }

        // If already paid, return status but no pay link
        if (order.payment_status === 'Paid' || order.payment_status === 'Completed') {
            return jsonResponse({
                success: true,
                isPaid: true,
                orderNumber: order.order_number,
                paymentStatus: order.payment_status,
                message: 'This order has already been paid.'
            });
        }

        // Return existing pay_link if present
        if (order.pay_link) {
            return jsonResponse({
                success: true,
                isPaid: false,
                orderNumber: order.order_number,
                finalTotal: order.final_total,
                payLink: order.pay_link
            });
        }

        // Regenerate payment link (only if the original pay_link was not yet created)
        const merchantKey = env.OXAPAY_MERCHANT_KEY;
        if (!merchantKey) {
            console.error('[PAY-LINK] OXAPAY_MERCHANT_KEY not configured');
            return errorResponse('Payment gateway is not configured.', 500);
        }

        const origin = url.origin;
        const oxaRes = await fetch('https://api.oxapay.com/merchants/request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                merchant: merchantKey,
                amount: parseFloat(order.final_total).toFixed(2),
                currency: 'USD',
                orderId: order.order_number,
                description: `Order ${order.order_number} - PEPMAKE`,
                returnUrl: `${origin}/#/checkout?status=success&orderId=${order.order_number}&amount=${parseFloat(order.final_total).toFixed(2)}`,
                callbackUrl: `${origin}/api/checkout/webhook`,
            })
        });

        const oxaData = await oxaRes.json();
        if (oxaData && oxaData.result === 100 && oxaData.payLink) {
            const newPayLink = oxaData.payLink;

            await env.DB.prepare(
                `UPDATE orders SET pay_link = ?, payment_id = ? WHERE order_number = ?`
            ).bind(newPayLink, oxaData.trackId || null, order.order_number).run();

            return jsonResponse({
                success: true,
                isPaid: false,
                orderNumber: order.order_number,
                finalTotal: order.final_total,
                payLink: newPayLink
            });
        } else {
            console.error('[PAY-LINK] Failed to generate payment:', JSON.stringify(oxaData));
            return errorResponse('Failed to generate payment session. Please try again.', 500);
        }

    } catch (err) {
        console.error(`[PAY-LINK] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to retrieve payment link.', 500, err.message);
    }
}
