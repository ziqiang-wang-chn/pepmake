import { getCartSession } from './cart-session.js';
import { sha256Hex, timingSafeEqualHex } from './crypto.js';

export async function getAuthorizedOrder(request, env, orderNumber) {
    const order = await env.DB.prepare(`SELECT * FROM orders WHERE order_number = ? LIMIT 1`)
        .bind(orderNumber).first();
    if (!order) return { order: null, authorized: false, session: null };

    const session = await getCartSession(request, env, { create: false });
    if (session && order.session_id === session.sessionId) {
        return { order, authorized: true, session };
    }

    const accessToken = new URL(request.url).searchParams.get('accessToken') || '';
    if (accessToken && order.payment_access_token_hash) {
        const providedHash = await sha256Hex(accessToken);
        if (await timingSafeEqualHex(providedHash, order.payment_access_token_hash)) {
            return { order, authorized: true, session };
        }
    }

    return { order, authorized: false, session };
}
