import { errorResponse } from '../../_utils/response.js';
import { sha256Hex, timingSafeEqualHex } from '../../_utils/crypto.js';
import { getConfig } from '../../_utils/site-config.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';
import { settlePaidAttempt, settleFailedAttempt } from '../../_utils/payment-settlement.js';
import { isValidOrderNumber, normalizeOrderNumber } from '../../_utils/order-number.js';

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
        const payloadHash = await sha256Hex(rawBody);

        const result = paidStatuses.has(status)
            ? await settlePaidAttempt(context, env, {
                order, attempt, trackId, amountCents, currency, payloadHash, provider,
                status,
                underpaid: underpaidStatuses.has(status),
            })
            : await settleFailedAttempt(env, {
                order, attempt, trackId, status, currency, payloadHash, provider,
            });

        // Successful (and accepted-but-flagged) callbacks also leave an audit
        // trail in the debug table, so a processed callback is distinguishable
        // from one that never reached the function at all.
        const acceptedHit = recordWebhookHit(env, request, {
            signature,
            matched: matchedSecret,
            reason: `accepted:${result.reason || status}`,
            orderNumber,
            trackId,
            status,
            body: rawBody,
        });
        if (context.waitUntil) context.waitUntil(acceptedHit);

        console.log(JSON.stringify({
            event: 'oxapay_webhook_processed',
            orderNumber,
            trackId,
            status,
            settled: result.settled,
            reason: result.reason,
        }));
        return new Response('ok');
    } catch (err) {
        console.error(JSON.stringify({ event: 'webhook_failed', error: err.message, stack: err.stack }));
        return errorResponse('Webhook processing failed.', 500);
    }
}

