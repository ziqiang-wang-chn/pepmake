/**
 * POST /api/checkout/upload-proof
 * Customer uploads payment proof for Wise/PayPal manual payment.
 * Sends notification to customer and staff after receiving proof.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { getAuthorizedOrder } from '../../_utils/order-access.js';
import { isSameOriginRequest } from '../../_utils/cart-session.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';
import { sendEmail, proofSubmittedEmail, staffProofNotifyHtml, sendStaffNotification } from '../../_utils/email.js';

export async function onRequestPost({ request, env, waitUntil }) {
    const ctx = { waitUntil };
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);

        const formData = await request.formData();
        const orderNumber = (formData.get('orderNumber') || '').toString().trim();
        const note = (formData.get('note') || '').toString().trim();
        const transferAmount = parseFloat(formData.get('transferAmount') || '0') || null;
        const transactionRef = (formData.get('transactionRef') || '').toString().trim() || null;

        if (!orderNumber) return errorResponse('Order number is required.', 400);

        // D1-backed rate limit: at most 5 proof uploads per order per hour.
        if (!(await checkRateLimit(env, 'upload-proof', orderNumber, 5, 3600))) {
            return errorResponse('Too many proof uploads. Please try again later.', 429);
        }

        // Authorize via accessToken in URL (same model as pay-link)
        const url = new URL(request.url);
        const access = await getAuthorizedOrder(request, env, orderNumber);
        if (!access.order || !access.authorized) return errorResponse('Order not found or access denied.', 404);

        const order = access.order;
        if (order.payment_status === 'Paid') {
            return errorResponse('Order is already paid.', 409);
        }

        // Handle file uploads (supports multiple files)
        const proofUrls = [];
        const files = formData.getAll('proof');
        const maxBytes = 10 * 1024 * 1024; // 10MB per file

        for (const file of files) {
            if (file && typeof file === 'object' && file.name && file.size > 0) {
                if (file.size > maxBytes) return errorResponse(`File "${file.name}" exceeds 10MB limit.`, 400);

                const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
                const fileKey = `payment-proofs/${orderNumber}_${Date.now()}_${sanitized}`;
                await env.BUCKET.put(fileKey, await file.arrayBuffer(), {
                    // SECURITY: never trust client-provided MIME. Force binary
                    // download so uploaded proofs can't execute as HTML/SVG.
                    httpMetadata: { contentType: 'application/octet-stream', contentDisposition: 'attachment' },
                    customMetadata: { orderNumber, uploadedAt: new Date().toISOString() }
                });
                proofUrls.push(`/r2/${fileKey}`);
            }
        }

        if (proofUrls.length === 0) return errorResponse('Please upload at least one payment proof.', 400);
        const proofUrl = proofUrls.join(','); // comma-separated for single column storage

        // Update order
        await env.DB.prepare(`
            UPDATE orders SET payment_proof_url = COALESCE(?, payment_proof_url),
                              payment_proof_note = CASE WHEN ? != '' THEN ? ELSE payment_proof_note END,
                              transfer_amount = COALESCE(?, transfer_amount),
                              transaction_ref = COALESCE(?, transaction_ref),
                              payment_status = 'ProofSubmitted',
                              updated_at = datetime('now')
            WHERE order_number = ? AND order_status = 'Pending'
        `).bind(proofUrl, note, note, transferAmount, transactionRef, orderNumber).run();

        // Send customer notification
        const updatedOrder = await env.DB.prepare(`SELECT * FROM orders WHERE order_number = ?`).bind(orderNumber).first();
        sendEmail({
            env, to: updatedOrder.customer_email,
            subject: `[PEPMAKE] Proof Received - Order ${orderNumber}`,
            htmlText: proofSubmittedEmail(updatedOrder),
        }).catch(e => console.error('[PROOF] Customer email failed:', e.message));

        // Send staff notification
        sendStaffNotification(ctx, env,
            `[STAFF] Manual Payment - ${orderNumber} $${parseFloat(updatedOrder.final_total || 0).toFixed(2)} (${updatedOrder.payment_method || 'Manual'})`,
            staffProofNotifyHtml(updatedOrder)
        );

        return jsonResponse({
            success: true,
            orderNumber,
            message: 'Payment proof received. We will review and confirm your order shortly.'
        });

    } catch (err) {
        console.error('[UPLOAD-PROOF] Error:', err.message, err.stack);
        return errorResponse(err.message || 'Failed to upload payment proof.', 500);
    }
}
