/**
 * Reconciliation fallback for OxaPay payments.
 *
 * The webhook is the primary signal. This module covers the case where the
 * callback was rejected (bad signature), lost, or never retried: it asks
 * OxaPay's Payment Information endpoint what actually happened, then settles
 * through the same `payment-settlement` helpers the webhook uses.
 *
 * Two entry points:
 *   - reconcileOrder()         one order, used by the checkout status poller
 *                              and by the admin "reconcile now" endpoint
 *   - sweepPendingPayments()   a small batch of stale pending orders, used as
 *                              an opportunistic sweep behind status requests
 */
import { fetchOxaPayment } from './oxapay-inquiry.js';
import { settlePaidAttempt, settleFailedAttempt } from './payment-settlement.js';
import { sha256Hex } from './crypto.js';
import { getConfig } from './site-config.js';

const CHECK_WINDOW_SECONDS = 120;
const SWEEP_WINDOW_SECONDS = 300;

const PAID = new Set(['paid', 'completed', 'confirmed']);
const UNDERPAID = new Set(['underpaid', 'under_paid']);
const FAILED = new Set(['expired', 'failed']);

async function throttle(env, table, keyColumn, key, windowSeconds) {
    // Returns true when a check is allowed (and records it), false when the
    // order was checked recently.
    try {
        const row = await env.DB.prepare(`
            SELECT checked_at FROM ${table}
            WHERE ${keyColumn} = ?
              AND datetime(checked_at, '+${windowSeconds} seconds') > datetime('now')
            LIMIT 1
        `).bind(key).first();
        if (row) return false;
        await env.DB.prepare(`
            INSERT INTO ${table} (${keyColumn}, checked_at) VALUES (?, datetime('now'))
            ON CONFLICT(${keyColumn}) DO UPDATE SET checked_at = datetime('now')
        `).bind(key).run();
        return true;
    } catch (err) {
        // A missing throttle table must not block reconciliation.
        console.error(JSON.stringify({ event: 'reconcile_throttle_failed', table, error: err.message }));
        return true;
    }
}

/**
 * @returns {Promise<{checked: boolean, settled?: boolean, reason?: string, status?: string}>}
 */
export async function reconcileOrder(context, env, order, { force = false } = {}) {
    if (!order || order.payment_status !== 'Pending' || !order.payment_id) {
        return { checked: false, reason: 'not_pending' };
    }
    if (!force && !(await throttle(env, 'payment_reconcile_checks', 'order_id', order.id, CHECK_WINDOW_SECONDS))) {
        return { checked: false, reason: 'throttled' };
    }

    const trackId = String(order.payment_id);
    const attempt = await env.DB.prepare(`
        SELECT * FROM payment_attempts WHERE order_id = ? AND track_id = ? LIMIT 1
    `).bind(order.id, trackId).first();
    if (!attempt) return { checked: true, reason: 'attempt_not_found' };

    const payment = await fetchOxaPayment(env, trackId);
    if (!payment.ok) {
        console.error(JSON.stringify({
            event: 'reconcile_lookup_failed',
            orderNumber: order.order_number,
            trackId,
            reason: payment.reason,
        }));
        return { checked: true, reason: `lookup_${payment.reason || 'failed'}` };
    }

    const status = payment.status || '';
    if (!PAID.has(status) && !UNDERPAID.has(status) && !FAILED.has(status)) {
        return { checked: true, reason: `status_${status || 'unknown'}`, status };
    }

    const currency = String(payment.currency || '').toUpperCase();
    const expectedCurrency = String(attempt.currency || 'USD').toUpperCase();
    if ((PAID.has(status) || UNDERPAID.has(status))
        && (!Number.isFinite(payment.amountCents) || payment.amountCents <= 0 || currency !== expectedCurrency)) {
        return { checked: true, reason: 'amount_mismatch', status };
    }

    const provider = await getConfig(env, 'PAYMENT_PROVIDER') || 'OxaPay';
    const payloadHash = await sha256Hex(`inquiry:${trackId}:${status}:${payment.amountCents}`);

    if (PAID.has(status) || UNDERPAID.has(status)) {
        const result = await settlePaidAttempt(context, env, {
            order,
            attempt,
            trackId,
            amountCents: payment.amountCents,
            currency,
            payloadHash,
            provider,
            status: UNDERPAID.has(status) ? 'underpaid' : 'paid',
            underpaid: UNDERPAID.has(status),
        });
        return { checked: true, ...result, status };
    }

    const result = await settleFailedAttempt(env, {
        order, attempt, trackId, status, currency, payloadHash, provider,
    });
    return { checked: true, ...result, status };
}

/**
 * Reconciles up to `limit` stale pending orders. Throttled globally so it can
 * piggyback on ordinary status requests without hammering OxaPay.
 */
export async function sweepPendingPayments(context, env, { limit = 5, olderThanMinutes = 15, force = false } = {}) {
    if (!force && !(await throttle(env, 'payment_reconcile_state', 'key', 'sweep', SWEEP_WINDOW_SECONDS))) {
        return { swept: 0, results: [] };
    }

    const rows = await env.DB.prepare(`
        SELECT * FROM orders
        WHERE payment_status = 'Pending'
          AND payment_id IS NOT NULL
          AND order_status = 'Pending'
          AND created_at < datetime('now', '-${Number(olderThanMinutes) || 15} minutes')
        ORDER BY created_at ASC
        LIMIT ?
    `).bind(Number(limit) || 5).all();

    const results = [];
    for (const order of rows.results || []) {
        try {
            const result = await reconcileOrder(context, env, order, { force: true });
            results.push({ orderNumber: order.order_number, ...result });
        } catch (err) {
            results.push({ orderNumber: order.order_number, checked: false, reason: err.message });
        }
    }
    return { swept: results.length, results };
}
