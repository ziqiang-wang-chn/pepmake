import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { appendCartCookie } from '../../_utils/cart-session.js';
import { initializeCart } from '../../_utils/cart.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';

export async function onRequestGet({ request, env }) {
    try {
        await ensurePaymentCartSchema(env);
        const { session, cart } = await initializeCart(request, env);
        return appendCartCookie(jsonResponse({ success: true, ...cart }), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'cart_load_failed', error: err.message }));
        return errorResponse('Failed to load cart.', 500);
    }
}
