/**
 * Single settlement path for OxaPay payments.
 *
 * Every channel that can learn about a payment — the webhook callback, the
 * OxaPay `inquiry` reconciliation used by the checkout status poller, and the
 * admin "reconcile now" endpoint — calls these helpers, so order state, the
 * duplicate guard, cart clearing and the two notification emails can never
 * drift between channels.
 */
import { sha256Hex } from './crypto.js';
import { sendEmail, paymentReceivedEmail, staffNotifyPaymentHtml, sendStaffNotification } from './email.js';
import { getNumber, getSiteUrl } from './site-config.js';
import { loadCart, replaceCartItems } from './cart.js';

function dollars(cents) {
    return Number((cents / 100).toFixed(2)).toFixed(2);
}

function eventInsert(env, { provider, eventKey, orderNumber, trackId, status, amountCents, currency, payloadHash }) {
    return env.DB.prepare(`
        INSERT OR IGNORE INTO payment_webhook_events
            (provider, event_key, order_number, track_id, status, amount_cents, currency, payload_hash, processed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `).bind(provider, eventKey, orderNumber, trackId, status, amountCents, currency || null, payloadHash);
}

async function queueReceipt(context, env, order, items, trackId) {
    const html = paymentReceivedEmail(order, items, await getSiteUrl(env));
    const job = sendEmail({
        env,
        to: order.customer_email,
        subject: `[PEPMAKE] Payment Confirmed - Order ${order.order_number}`,
        htmlText: html,
    }).catch(err => console.error(JSON.stringify({
        event: 'receipt_email_failed',
        orderNumber: order.order_number,
        error: err.message,
    })));
    if (context?.waitUntil) context.waitUntil(job);
    else await job;

    const staffHtml = staffNotifyPaymentHtml(order, items);
    sendStaffNotification(context, env,
        `[STAFF] Payment - ${order.order_number} $${parseFloat(order.final_total || 0).toFixed(2)}`,
        staffHtml);
}

/**
 * Marks a paid / underpaid payment as settled.
 *
 * @returns {Promise<{settled: boolean, reason?: string, eventKey: string, overpaid?: boolean}>}
 */
export async function settlePaidAttempt(context, env, {
    order,
    attempt,
    trackId,
    amountCents,
    currency,
    payloadHash,
    provider,
    status = 'paid',
    underpaid = false,
}) {
    // Include the amount so an Underpaid event for the same trackId does not
    // swallow the later Paid callback when the customer tops up the difference.
    const eventKey = `${trackId}:${status}:${amountCents}`;
    const statement = eventInsert(env, {
        provider, eventKey,
        orderNumber: order.order_number,
        trackId, status, amountCents, currency,
        payloadHash: payloadHash || await sha256Hex(eventKey),
    });

    const expectedCents = Number(attempt.amount_cents);
    // Guard against stale payment attempts: never settle for less than
    // the order's CURRENT total (an old pay-link could carry an older,
    // lower amount after the order was renewed/re-priced).
    const currentTotalCents = Math.round(Number(order.final_total || 0) * 100);
    const expected = Math.max(expectedCents, currentTotalCents);
    const tolerance = await getNumber(env, 'UNDERPAID_TOLERANCE_CENTS');
    const safeTolerance = Number.isFinite(tolerance) ? tolerance : 50;

    if (underpaid || amountCents < expected - safeTolerance) {
        const results = await env.DB.batch([
            statement,
            env.DB.prepare(`
                UPDATE payment_attempts SET status = 'Underpaid', updated_at = datetime('now') WHERE id = ?
            `).bind(attempt.id),
            env.DB.prepare(`
                UPDATE orders SET payment_status = 'Underpaid', updated_at = datetime('now')
                WHERE id = ? AND order_status = 'Pending'
                  AND NOT EXISTS (SELECT 1 FROM payment_attempts pa
                                  WHERE pa.order_id = orders.id AND pa.id > ?)
            `).bind(order.id, attempt.id),
        ]);
        if (!results[0]?.meta?.changes) return { settled: false, reason: 'duplicate', eventKey };
        return { settled: true, reason: 'underpaid', eventKey };
    }

    const overpaid = amountCents > expected + safeTolerance;

    const batch = [
        statement,
        env.DB.prepare(`
            UPDATE payment_attempts SET status = 'Paid', updated_at = datetime('now')
            WHERE id = ? AND status IN ('Pending', 'Underpaid')
        `).bind(attempt.id),
        env.DB.prepare(`
            UPDATE orders
            SET payment_status = 'Paid', order_status = 'Confirmed', confirmed_at = datetime('now'),
                payment_id = ?, updated_at = datetime('now')
            WHERE id = ? AND order_status = 'Pending'
        `).bind(trackId, order.id),
    ];
    const results = await env.DB.batch(batch);
    if (!results[0]?.meta?.changes) return { settled: false, reason: 'duplicate', eventKey };

    if (!results[2]?.meta?.changes) {
        // Already settled on a prior callback: nothing to do.
        if (order.payment_status === 'Paid' || order.order_status === 'Confirmed') {
            return { settled: false, reason: 'already_settled', eventKey };
        }
        // The order is Pending but a newer payment attempt exists (order was
        // renewed/re-priced): leave it to the newer attempt's callback.
        if (order.order_status === 'Pending') {
            return { settled: false, reason: 'superseded_attempt', eventKey };
        }
        // Late payment on an abandoned / expired / cancelled draft. Do not
        // resurrect the order silently: flag it for manual review and alert
        // staff so the customer is either confirmed or refunded.
        try {
            await env.DB.prepare(`
                UPDATE orders
                SET payment_status = 'ManualPending', payment_id = ?, updated_at = datetime('now')
                WHERE id = ?
            `).bind(trackId, order.id).run();
            await env.DB.prepare(`
                UPDATE payment_attempts SET status = 'Paid', updated_at = datetime('now') WHERE id = ?
            `).bind(attempt.id).run();

            const alertHtml = `
                <div style="font-family:monospace;max-width:520px;margin:20px auto;padding:20px;background:#0f172a;border:1px solid #ef4444;border-radius:8px;color:#cbd5e1;font-size:13px;">
                    <h2 style="color:#ef4444;margin-top:0;">Late Payment on Non-Pending Order</h2>
                    <p>Order: <strong style="color:#f8fafc;">${order.order_number}</strong></p>
                    <p>Previous status: <strong>${order.order_status} / ${order.payment_status}</strong></p>
                    <p>Expected: <strong>$${dollars(expected)}</strong></p>
                    <p>Paid: <strong style="color:#10b981;">$${dollars(amountCents)}</strong></p>
                    <p>Track ID: <strong>${trackId}</strong></p>
                    <p>Customer: ${order.customer_name || ''} (${order.customer_email || ''})</p>
                    <p style="color:#94a3b8;">Order was held for manual review. Confirm the match or arrange a refund.</p>
                </div>`;
            sendStaffNotification(context, env,
                `[STAFF] Late payment - ${order.order_number} $${dollars(amountCents)} on ${order.order_status} order`,
                alertHtml);
        } catch (err) {
            console.error(JSON.stringify({
                event: 'manual_review_escalation_failed',
                orderNumber: order.order_number,
                error: err.message,
            }));
        }
        return { settled: false, reason: 'manual_review', eventKey };
    }

    // Limited-use campaign codes are counted only once the payment has been
    // confirmed (and only on the call that actually flipped the order), so
    // retried webhooks and abandoned checkouts cannot burn the quota.
    if (order.referrer_code) {
        try {
            await env.DB.prepare(`
                UPDATE partner_codes SET usage_count = COALESCE(usage_count, 0) + 1
                WHERE campaign_code = ?
            `).bind(order.referrer_code).run();
        } catch (err) {
            console.error(JSON.stringify({ event: 'partner_usage_count_failed', orderNumber: order.order_number, error: err.message }));
        }
    }

    // Payment confirmed — the cart is no longer needed. Clear it now (not before payment).
    try {
        const paidCart = await loadCart(env, order.session_id);
        await replaceCartItems(env, order.session_id, [], paidCart.version);
    } catch (err) {
        console.error(JSON.stringify({ event: 'cart_clear_failed', orderNumber: order.order_number, error: err.message }));
    }

    const itemResult = await env.DB.prepare(`
        SELECT product_name AS name, specification AS specName, unit_price AS price, quantity
        FROM order_items WHERE order_id = ? ORDER BY id
    `).bind(order.id).all();
    queueReceipt(context, env, order, itemResult.results || [], trackId);

    if (overpaid) {
        const overpayHtml = `
            <div style="font-family:monospace;max-width:520px;margin:20px auto;padding:20px;background:#0f172a;border:1px solid #f59e0b;border-radius:8px;color:#cbd5e1;font-size:13px;">
                <h2 style="color:#f59e0b;margin-top:0;">Overpayment Detected</h2>
                <p>Order: <strong style="color:#f8fafc;">${order.order_number}</strong></p>
                <p>Expected: <strong>$${dollars(expected)}</strong></p>
                <p>Paid: <strong style="color:#10b981;">$${dollars(amountCents)}</strong></p>
                <p>Customer: ${order.customer_name || ''} (${order.customer_email || ''})</p>
                <p style="color:#94a3b8;">Order was confirmed. Please arrange a refund for the difference.</p>
            </div>`;
        sendStaffNotification(context, env,
            `[STAFF] Overpayment - ${order.order_number} paid $${dollars(amountCents)} vs $${dollars(expected)}`,
            overpayHtml);
    }

    return { settled: true, reason: 'paid', eventKey, overpaid };
}

/**
 * Marks an expired / failed payment attempt and releases the order for a new link.
 */
export async function settleFailedAttempt(env, {
    order,
    attempt,
    trackId,
    status = 'expired',
    currency,
    payloadHash,
    provider,
}) {
    const eventKey = `${trackId}:${status}:null`;
    const statement = eventInsert(env, {
        provider, eventKey,
        orderNumber: order.order_number,
        trackId, status, amountCents: null, currency,
        payloadHash: payloadHash || await sha256Hex(eventKey),
    });

    const nextStatus = status === 'expired' ? 'Expired' : 'Failed';
    const results = await env.DB.batch([
        statement,
        env.DB.prepare(`UPDATE payment_attempts SET status = ?, updated_at = datetime('now') WHERE id = ?`)
            .bind(nextStatus, attempt.id),
        env.DB.prepare(`
            UPDATE orders
            SET payment_status = ?, pay_link = NULL, payment_id = NULL, updated_at = datetime('now')
            WHERE id = ? AND order_status = 'Pending'
              AND NOT EXISTS (SELECT 1 FROM payment_attempts pa
                              WHERE pa.order_id = orders.id AND pa.id > ?)
        `).bind(nextStatus, order.id, attempt.id),
    ]);
    if (!results[0]?.meta?.changes) return { settled: false, reason: 'duplicate', eventKey };
    return { settled: true, reason: nextStatus, eventKey };
}
