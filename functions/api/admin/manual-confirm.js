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

export async function onRequestPost({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const body = await request.json();
        const { orderNumber, action, feedback } = body; // action: 'approve' | 'reject'

        if (!orderNumber) return errorResponse('Order number is required.', 400);
        if (!['approve', 'reject'].includes(action)) return errorResponse('Action must be approve or reject.', 400);

        const order = await env.DB.prepare(`SELECT * FROM orders WHERE order_number = ? LIMIT 1`).bind(orderNumber).first();
        if (!order) return errorResponse('Order not found.', 404);

        if (action === 'approve') {
            if (order.payment_status === 'Paid' || order.order_status === 'Confirmed') {
                return errorResponse('Order is already confirmed.', 409);
            }

            await env.DB.prepare(`
                UPDATE orders SET payment_status = 'Paid', order_status = 'Confirmed',
                    confirmed_at = datetime('now'), updated_at = datetime('now')
                WHERE order_number = ?
            `).bind(orderNumber).run();

            sendEmail({
                env, to: order.customer_email,
                subject: `[PEPMAKE] Order Confirmed - ${orderNumber}`,
                htmlText: manualApprovedEmail(order),
            }).catch(e => console.error('[MANUAL-CONFIRM] Approved email failed:', e.message));

            return jsonResponse({ success: true, orderNumber, action: 'approved', message: 'Order confirmed and customer notified.' });
        }

        // Reject
        const reason = (feedback || '').trim();
        if (!reason) return errorResponse('Feedback is required when rejecting.', 400);

        await env.DB.prepare(`
            UPDATE orders SET payment_status = 'ProofRejected', staff_feedback = ?, updated_at = datetime('now')
            WHERE order_number = ?
        `).bind(reason, orderNumber).run();

        sendEmail({
            env, to: order.customer_email,
            subject: `[PEPMAKE] Payment Update - ${orderNumber}`,
            htmlText: manualRejectedEmail(order, reason),
        }).catch(e => console.error('[MANUAL-CONFIRM] Rejected email failed:', e.message));

        return jsonResponse({ success: true, orderNumber, action: 'rejected', message: 'Feedback sent to customer.' });
    } catch (err) {
        console.error('[MANUAL-CONFIRM] Error:', err.message);
        return errorResponse('Failed to process confirmation.', 500);
    }
}
