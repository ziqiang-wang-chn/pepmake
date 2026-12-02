/**
 * POST /api/admin/manual-confirm
 * Admin manually approves or rejects a payment proof.
 * Approve → customer gets confirmation email
 * Reject → customer gets staff feedback + can resubmit
 *
 * SECURITY: JWT admin auth required.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';
import { sendEmail, manualApprovedEmail, manualRejectedEmail } from '../../_utils/email.js';
import { loadCart, replaceCartItems } from '../../_utils/cart.js';

export async function onRequestGet({ request, env }) {
    const auth = await authenticateAdmin(request, env);
    if (!auth.authenticated) return errorResponse(auth.error, 401);
    return errorResponse('Method not allowed.', 405);
}

export async function onRequestPost({ request, env, waitUntil }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const body = await request.json();
        const { orderNumber, action, feedback, message } = body; // action: 'approve' | 'reject'
        // approve: message (customer-facing, optional) — sent in email
        // reject: feedback (required) — sent to customer as rejection reason

        if (!orderNumber) return errorResponse('Order number is required.', 400);
        if (!['approve', 'reject'].includes(action)) return errorResponse('Action must be approve or reject.', 400);

        const order = await env.DB.prepare(`SELECT * FROM orders WHERE order_number = ? LIMIT 1`).bind(orderNumber).first();
        if (!order) return errorResponse('Order not found.', 404);

        if (action === 'approve') {
            console.log(`[MANUAL-CONFIRM] Approve attempt: orderNumber=${orderNumber}, payment_status=${order.payment_status}, order_status=${order.order_status}`);
            if (order.payment_status === 'Paid') {
                console.log(`[MANUAL-CONFIRM] Blocked: order already paid`);
                return errorResponse('Order is already paid.', 409);
            }

            const customerMsg = (message || '').trim();

            const result = await env.DB.prepare(`
                UPDATE orders SET payment_status = 'Paid', order_status = 'Confirmed',
                    confirmed_at = datetime('now'), updated_at = datetime('now')
                WHERE order_number = ? AND order_status = 'Pending'
                  AND payment_status NOT IN ('Paid', 'Completed')
            `).bind(orderNumber).run();
            if ((result.meta?.changes || 0) === 0) {
                return errorResponse('Order is not in a state that can be approved.', 409);
            }

            // Order is settled — clear the customer's cart so it cannot be checked out again.
            if (order.session_id) {
                try {
                    const cart = await loadCart(env, order.session_id);
                    await replaceCartItems(env, order.session_id, [], cart.version);
                } catch (err) {
                    console.error('[MANUAL-CONFIRM] Cart clear failed:', err.message);
                }
            }

            const approvePromise = sendEmail({
                env, to: order.customer_email,
                subject: `[PEPMAKE] Order Confirmed - ${orderNumber}`,
                htmlText: manualApprovedEmail(order, customerMsg || null),
            }).catch(e => console.error('[MANUAL-CONFIRM] Approved email failed:', e.message));
            waitUntil(approvePromise);

            return jsonResponse({ success: true, orderNumber, action: 'approved', message: 'Order confirmed and customer notified.' });
        }

        // Reject
        const reason = (feedback || '').trim();
        if (!reason) return errorResponse('Feedback is required when rejecting.', 400);

        await env.DB.prepare(`
            UPDATE orders SET payment_status = 'ProofRejected', staff_feedback = ?, updated_at = datetime('now')
            WHERE order_number = ? AND order_status = 'Pending'
        `).bind(reason, orderNumber).run();

        const rejectPromise = sendEmail({
            env, to: order.customer_email,
            subject: `[PEPMAKE] Payment Update - ${orderNumber}`,
            htmlText: manualRejectedEmail(order, reason),
        }).catch(e => console.error('[MANUAL-CONFIRM] Rejected email failed:', e.message));
        waitUntil(rejectPromise);

        return jsonResponse({ success: true, orderNumber, action: 'rejected', message: 'Feedback sent to customer.' });
    } catch (err) {
        console.error('[MANUAL-CONFIRM] Error:', err.message);
        return errorResponse('Failed to process confirmation.', 500);
    }
}
