/**
 * OxaPay Payment Information lookup.
 *
 * Used only as a reconciliation fallback: the webhook is the primary signal,
 * but a callback that was rejected, lost, or never retried would otherwise
 * leave a genuinely paid order pending forever.
 *
 * OxaPay now serves payment information from the v1 API
 * (`GET /v1/payment/{track_id}` with a `merchant_api_key` header). The legacy
 * `POST /merchants/inquiry` endpoint is kept as a fallback because it rejects
 * newer merchant keys with result code 102 ("Invalid merchant API key").
 */
import { getConfig } from './site-config.js';

function apiOrigin(url) {
    try {
        return new URL(url).origin;
    } catch {
        return 'https://api.oxapay.com';
    }
}

async function v1Url(env) {
    const configured = await getConfig(env, 'OXAPAY_API_URL') || 'https://api.oxapay.com/merchants/request';
    return apiOrigin(configured);
}

async function legacyInquiryUrl(env) {
    const configured = await getConfig(env, 'OXAPAY_INQUIRY_URL');
    if (configured) return configured;
    const requestUrl = await getConfig(env, 'OXAPAY_API_URL') || 'https://api.oxapay.com/merchants/request';
    return requestUrl.replace(/\/merchants\/request\/?$/, '/merchants/inquiry');
}

function normalize({ status, amount, currency, orderNumber }) {
    const cents = Math.round(Number(amount) * 100);
    return {
        ok: true,
        status: String(status || '').trim().toLowerCase(),
        amountCents: Number.isFinite(cents) && cents > 0 ? cents : null,
        currency: String(currency || '').toUpperCase(),
        orderNumber: orderNumber ? String(orderNumber) : null,
    };
}

async function fetchV1(env, id) {
    const origin = await v1Url(env);
    const response = await fetch(`${origin}/v1/payment/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: {
            'merchant_api_key': env.OXAPAY_MERCHANT_KEY,
            'Content-Type': 'application/json',
        },
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
            ? AbortSignal.timeout(8000)
            : undefined,
    });
    if (!response.ok) {
        let snippet = '';
        try {
            snippet = (await response.text()).replace(/\s+/g, ' ').slice(0, 160);
        } catch { /* body may be empty */ }
        return { ok: false, reason: `v1_http_${response.status}:${snippet}` };
    }
    const payload = await response.json();
    const data = payload?.data;
    if (!data || (payload.status && payload.status >= 400)) {
        return { ok: false, reason: `v1_${payload?.message || 'error'}` };
    }
    return normalize({
        status: data.status,
        amount: data.amount,
        currency: data.currency,
        orderNumber: data.order_id,
    });
}

async function fetchLegacy(env, id) {
    // The legacy endpoint documents trackId as an integer; a JSON string is
    // rejected even with a valid key.
    const numericId = /^\d+$/.test(id) ? Number(id) : id;
    const response = await fetch(await legacyInquiryUrl(env), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: env.OXAPAY_MERCHANT_KEY, trackId: numericId }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
            ? AbortSignal.timeout(8000)
            : undefined,
    });
    if (!response.ok) {
        let snippet = '';
        try {
            snippet = (await response.text()).replace(/\s+/g, ' ').slice(0, 120);
        } catch { /* body may be empty */ }
        return { ok: false, reason: `http_${response.status}:${snippet}` };
    }
    const data = await response.json();
    if (!data || data.result !== 100) return { ok: false, reason: `result_${data?.result}`, raw: data };
    return normalize({
        status: data.status,
        amount: data.amount,
        currency: data.currency,
        orderNumber: data.orderId,
    });
}

/**
 * @returns {Promise<{ok: boolean, reason?: string, status?: string, amountCents?: number,
 *   currency?: string, orderNumber?: string, raw?: object}>}
 */
export async function fetchOxaPayment(env, trackId) {
    if (!env.OXAPAY_MERCHANT_KEY) return { ok: false, reason: 'not_configured' };
    const id = String(trackId || '').trim();
    if (!id) return { ok: false, reason: 'missing_track_id' };

    try {
        const primary = await fetchV1(env, id);
        if (primary.ok) return primary;

        const fallback = await fetchLegacy(env, id);
        if (fallback.ok) return fallback;

        // Keep both failure reasons so a bad key type is distinguishable from a
        // payment that simply does not exist.
        return { ok: false, reason: `v1(${primary.reason}) legacy(${fallback.reason})`, raw: fallback.raw };
    } catch (err) {
        return { ok: false, reason: err?.name === 'TimeoutError' ? 'timeout' : 'network' };
    }
}
