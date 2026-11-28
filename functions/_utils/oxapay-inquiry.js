/**
 * OxaPay Payment Information lookup (`/merchants/inquiry`).
 *
 * Used only as a reconciliation fallback: the webhook is the primary signal,
 * but a callback that was rejected, lost, or never retried would otherwise
 * leave a genuinely paid order pending forever.
 */
import { getConfig } from './site-config.js';

async function inquiryUrl(env) {
    const configured = await getConfig(env, 'OXAPAY_INQUIRY_URL');
    if (configured) return configured;
    const requestUrl = await getConfig(env, 'OXAPAY_API_URL') || 'https://api.oxapay.com/merchants/request';
    return requestUrl.replace(/\/merchants\/request\/?$/, '/merchants/inquiry');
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
        const response = await fetch(await inquiryUrl(env), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ merchant: env.OXAPAY_MERCHANT_KEY, trackId: id }),
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
                ? AbortSignal.timeout(8000)
                : undefined,
        });
        if (!response.ok) return { ok: false, reason: `http_${response.status}` };
        const data = await response.json();
        if (!data || data.result !== 100) {
            return { ok: false, reason: `result_${data?.result}`, raw: data };
        }
        const amount = Number(data.amount);
        return {
            ok: true,
            status: String(data.status || '').trim().toLowerCase(),
            amountCents: Number.isFinite(amount) ? Math.round(amount * 100) : null,
            currency: String(data.currency || '').toUpperCase(),
            orderNumber: data.orderId ? String(data.orderId) : null,
            raw: data,
        };
    } catch (err) {
        return { ok: false, reason: err?.name === 'TimeoutError' ? 'timeout' : 'network' };
    }
}
