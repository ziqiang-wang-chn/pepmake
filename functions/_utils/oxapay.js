import { sha256Hex } from './crypto.js';
import { getConfig } from './site-config.js';

export async function createOxaPayment({ request, env, order, accessToken, description }) {
    if (!env.OXAPAY_MERCHANT_KEY) {
        return { success: false, error: 'Payment service is temporarily unavailable.' };
    }

    const origin = new URL(request.url).origin;
    const returnUrl = new URL('/checkout', origin);
    returnUrl.searchParams.set('status', 'return');
    returnUrl.searchParams.set('orderId', order.order_number);
    returnUrl.searchParams.set('accessToken', accessToken);

    const oxaPayUrl = await getConfig(env, 'OXAPAY_API_URL') || 'https://api.oxapay.com/merchants/request';
    const currency = await getConfig(env, 'DEFAULT_CURRENCY') || 'USD';

    try {
        const response = await fetch(oxaPayUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                merchant: env.OXAPAY_MERCHANT_KEY,
                amount: Number(order.final_total).toFixed(2),
                currency,
                orderId: order.order_number,
                description,
                returnUrl: returnUrl.toString(),
                callbackUrl: `${origin}/api/checkout/webhook`,
            }),
        });

        const data = await response.json();
        if (!response.ok || data?.result !== 100 || !data?.payLink || !data?.trackId) {
            console.error(JSON.stringify({
                event: 'oxapay_session_failed',
                orderNumber: order.order_number,
                status: response.status,
                result: data?.result,
            }));
            return { success: false, error: 'Unable to create the payment session.' };
        }

        const accessTokenHash = await sha256Hex(accessToken);
        await env.DB.batch([
            env.DB.prepare(`
                INSERT INTO payment_attempts
                    (order_id, provider, track_id, amount_cents, currency, status, pay_link, created_at, updated_at)
                VALUES (?, 'OxaPay', ?, ?, 'USD', 'Pending', ?, datetime('now'), datetime('now'))
            `).bind(order.id, String(data.trackId), Math.round(Number(order.final_total) * 100), data.payLink),
            env.DB.prepare(`
                UPDATE orders
                SET pay_link = ?, payment_id = ?, payment_access_token_hash = ?,
                    payment_status = 'Pending', updated_at = datetime('now')
                WHERE id = ? AND order_status = 'Pending'
            `).bind(data.payLink, String(data.trackId), accessTokenHash, order.id),
        ]);

        return { success: true, payLink: data.payLink, trackId: String(data.trackId) };
    } catch (err) {
        console.error(JSON.stringify({
            event: 'oxapay_request_failed',
            orderNumber: order.order_number,
            error: err.message,
        }));
        return { success: false, error: 'Unable to create the payment session.' };
    }
}
