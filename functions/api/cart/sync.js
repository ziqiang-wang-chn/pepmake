import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { appendCartCookie, getCartSession, isSameOriginRequest } from '../../_utils/cart-session.js';
import { replaceCartItems } from '../../_utils/cart.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

export async function onRequestPatch({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        const contentLength = Number(request.headers.get('content-length') || 0);
        if (contentLength > 32000) return errorResponse('Cart payload is too large.', 413);
        await ensurePaymentCartSchema(env);

        const session = await getCartSession(request, env);
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'cart-sync-ip', ip, 60, 60)) ||
            !(await checkRateLimit(env, 'cart-sync-session', session.sessionId, 80, 60))) {
            return errorResponse('Too many cart updates. Please wait a moment.', 429);
        }

        const { items, version } = await request.json();
        if (!Array.isArray(items)) return errorResponse('items array is required.', 400);

        const result = await replaceCartItems(env, session.sessionId, items, version);
        if (result.conflict) {
            return appendCartCookie(jsonResponse({
                success: false,
                error: 'VERSION_CONFLICT',
                serverItems: result.cart.items,
                serverVersion: result.cart.version,
            }, 409), session.setCookie);
        }
        if (!result.valid) return errorResponse(result.error, 400);

        return appendCartCookie(jsonResponse({ success: true, ...result.cart }), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'cart_sync_failed', error: err.message }));
        return errorResponse('Failed to sync cart.', 500);
    }
}
