import { errorResponse } from '../../_utils/response.js';
import { sha256Hex, timingSafeEqualHex } from '../../_utils/crypto.js';
import { sendEmail, paymentReceivedEmail, staffNotifyPaymentHtml, sendStaffNotification } from '../../_utils/email.js';
import { getConfig, getSiteUrl } from '../../_utils/site-config.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';
import { getNumber } from '../../_utils/site-config.js';
import { loadCart, replaceCartItems } from '../../_utils/cart.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

function dollars(cents) {
    return Number((cents / 100).toFixed(2)).toFixed(2);
}

async function calculateHmac(secret, rawBody) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'],
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
    return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}

function parsePayload(rawBody) {
    let parsed;
    try {
        parsed = JSON.parse(rawBody);
    } catch {
        parsed = Object.fromEntries(new URLSearchParams(rawBody));
    }
    // Some OxaPay payloads wrap the invoice fields in a `data` object.
    if (parsed && typeof parsed.data === 'object' && parsed.data !== null && !parsed.status) {
        return parsed.data;
    }
    return parsed || {};
}

/**
 * Best-effort forensic record of every inbound callback. Kept tiny (body capped)
 * so a rejected callback still leaves an audit trail: without this a bad HMAC,
 * a missing orderId or a blocked network path all look identical (no event row).
 */
async function recordWebhookHit(env, request, fields) {
    try {
        await env.DB.prepare(`
            INSERT INTO payment_webhook_debug
                (received_at, ip, user_agent, signature, matched, reason, order_number, track_id, status, body)
            VALUES (datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
            request.headers.get('cf-connecting-ip') || '',
            (request.headers.get('user-agent') || '').slice(0, 200),
            (fields.signature || '').slice(0, 200),
            fields.matched || null,
            fields.reason || null,
            fields.orderNumber || null,
            fields.trackId || null,
            fields.status || null,
            (fields.body || '').slice(0, 1500),
        ).run();
    } catch (err) {
        console.error(JSON.stringify({ event: 'webhook_debug_failed', error: err.message }));
    }
}

async function queueReceipt(context, env, order, items, trackId) {
    const html = paymentReceivedEmail(order, items, await getSiteUrl(env));
    context.waitUntil(sendEmail({
        env,
        to: order.customer_email,
        subject: `[PEPMAKE] Payment Confirmed - Order ${order.order_number}`,
        htmlText: html,
    }).catch(err => console.error(JSON.stringify({ event: 'receipt_email_failed', orderNumber: order.order_number, error: err.message }))));

    // Internal staff notification
    const staffHtml = staffNotifyPaymentHtml(order, items);
    sendStaffNotification(context, env, `[STAFF] Payment - ${order.order_number} $${parseFloat(order.final_total || 0).toFixed(2)}`, staffHtml);
}

export async function onRequestPost(context) {
    const { request, env } = context;
    let rawBody = '';
    let signature = '';
    let matchedSecret = '';
    const reject = (reason, status, extra = {}) => {
        console.warn(JSON.stringify({
            event: 'oxapay_webhook_rejected',
            reason,
            status,
            hmacPresent: Boolean(signature),
            matchedSecret: matchedSecret || undefined,
            orderNumber: extra.orderNumber,
            trackId: extra.trackId,
            ray: request.headers.get('cf-ray') || undefined,
        }));
        const hit = recordWebhookHit(env, request, {
            signature,
            matched: matchedSecret,
            reason: `${status} ${reason}`,
            body: rawBody,
            ...extra,
        });
        if (context.waitUntil) context.waitUntil(hit);
        return errorResponse(reason, status);
    };
    try {
        rawBody = await request.text();
        signature = request.headers.get('hmac') || request.headers.get('x-oxapay-signature') || '';

        // OxaPay signs the raw body with the Merchant API Key (HMAC-SHA512).
        // OXAPAY_WEBHOOK_SECRET stays as a second candidate so a deployment that
        // stored a distinct shared secret keeps working; this is the one place
        // where a wrong secret used to reject every real callback silently.
        const candidates = [
            ['merchant_key', env.OXAPAY_MERCHANT_KEY],
            ['webhook_secret', env.OXAPAY_WEBHOOK_SECRET],
        ].filter(([, value]) => typeof value === 'string' && value.length > 0);
        if (!candidates.length) return reject('Webhook is not configured.', 503);

        await ensurePaymentCartSchema(env);

        if (!signature) return reject('Missing webhook signature.', 401);
        for (const [name, secret] of candidates) {
            const expected = await calculateHmac(secret, rawBody);
            if (await timingSafeEqualHex(signature, expected)) {
                matchedSecret = name;
                break;
            }
        }
        if (!matchedSecret) return reject('Invalid webhook signature.', 401);

        const payload = parsePayload(rawBody);
        const rawOrderNumber = payload.orderId || payload.order_id || payload.orderID;
        const trackId = String(payload.trackId || payload.track_id || payload.payment_id || '').trim();
        const status = String(payload.status || payload.payment_status || '').trim().toLowerCase();
        if (!trackId || !status) return reject('Invalid webhook payload.', 400, { trackId, status });

        // OxaPay does not always echo orderId back: fall back to the track ID,
        // which is unique per payment attempt, to resolve the order.
        let order = null;
        let orderNumber = normalizeOrderNumber(rawOrderNumber);
        if (isValidOrderNumber(orderNumber)) {
            order = await env.DB.prepare(`SELECT * FROM orders WHERE order_number = ? LIMIT 1`)
                .bind(orderNumber).first();
        }
        let attempt = trackId ? await env.DB.prepare(`
            SELECT * FROM payment_attempts WHERE track_id = ? LIMIT 1
        `).bind(trackId).first() : null;
        if (!order && attempt) {
            order = await env.DB.prepare(`SELECT * FROM orders WHERE id = ? LIMIT 1`)
                .bind(attempt.order_id).first();
        }
        if (!order) return reject('Order not found.', 404, { trackId, orderNumber, status });
        orderNumber = order.order_number;

        if (!attempt) {
            attempt = await env.DB.prepare(`
                SELECT * FROM payment_attempts WHERE order_id = ? AND track_id = ? LIMIT 1
            `).bind(order.id, trackId).first();
        }
        if (!attempt) return reject('Payment attempt not found.', 409, { trackId, orderNumber, status });

        if (status === 'waiting' || status === 'confirming' || status === 'paying' || status === 'new') {
            return new Response('ok');
        }

        const paidStatuses = new Set(['paid', 'completed', 'confirmed']);
        const failedStatuses = new Set(['failed', 'expired']);
        const underpaidStatuses = new Set(['underpaid', 'under_paid']);
        if (!paidStatuses.has(status) && !failedStatuses.has(status) && !underpaidStatuses.has(status)) {
            return reject('Unsupported payment status.', 400, { trackId, orderNumber, status });
        }

        const currency = String(payload.currency || '').toUpperCase();
        let amountCents = null;
        if (paidStatuses.has(status) || underpaidStatuses.has(status)) {
            const amount = Number(payload.amount);
            const expectedCurrency = String(attempt.currency || 'USD').toUpperCase();
            if (!Number.isFinite(amount) || amount <= 0 || currency !== expectedCurrency) {
                return reject('Invalid payment amount or currency.', 400, { trackId, orderNumber, status });
            }
            amountCents = Math.round(amount * 100);
        }

        const provider = await getConfig(env, 'PAYMENT_PROVIDER') || 'OxaPay';
        // Include the amount so an Underpaid event for the same trackId does not
        // swallow the later Paid callback when the customer tops up the difference.
        const eventKey = `${trackId}:${status}:${amountCents}`;
        const payloadHash = await sha256Hex(rawBody);
        const eventStatement = env.DB.prepare(`
            INSERT OR IGNORE INTO payment_webhook_events
                (provider, event_key, order_number, track_id, status, amount_cents, currency, payload_hash, processed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `).bind(provider, eventKey, orderNumber, trackId, status, amountCents, currency || null, payloadHash);

        if (paidStatuses.has(status)) {
            const expectedCents = Number(attempt.amount_cents);
            // Guard against stale payment attempts: never settle for less than
            // the order's CURRENT total (an old pay-link could carry an older,
            // lower amount after the order was renewed/re-priced).
            const currentTotalCents = Math.round(Number(order.final_total || 0) * 100);
            const expected = Math.max(expectedCents, currentTotalCents);
            const tolerance = await getNumber(env, 'UNDERPAID_TOLERANCE_CENTS');
            const safeTolerance = Number.isFinite(tolerance) ? tolerance : 50;
            if (underpaidStatuses.has(status) || amountCents < expected - safeTolerance) {
                const results = await env.DB.batch([
                    eventStatement,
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
                if (!results[0]?.meta?.changes) return new Response('ok');
                return new Response('ok');
            }

            const overpaid = amountCents > expected + safeTolerance;

            const results = await env.DB.batch([
                eventStatement,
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
            ]);
            if (!results[0]?.meta?.changes) return new Response('ok');
            if (!results[2]?.meta?.changes) return new Response('ok');

            // Payment confirmed — the cart is no longer needed. Clear it now (not before payment).
            const paidCart = await loadCart(env, order.session_id);
            await replaceCartItems(env, order.session_id, [], paidCart.version);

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
            return new Response('ok');
        }

        const nextStatus = status === 'expired' ? 'Expired' : 'Failed';
        const results = await env.DB.batch([
            eventStatement,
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
        if (!results[0]?.meta?.changes) return new Response('ok');
        return new Response('ok');
    } catch (err) {
        console.error(JSON.stringify({ event: 'webhook_failed', error: err.message, stack: err.stack }));
        return errorResponse('Webhook processing failed.', 500);
    }
}
