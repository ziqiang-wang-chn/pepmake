import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { sha256Hex } from '../../_utils/crypto.js';
import { appendCartCookie, getCartSession, isSameOriginRequest } from '../../_utils/cart-session.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';
import { validateEmail } from '../../_utils/validation.js';

export async function onRequestPost({ request, env }) {
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'save-draft', clientIp, 10, 600))) {
            return errorResponse('Too many attempts. Please try again later.', 429);
        }
        const { email, customerName, countryCode, promoCode, phone, address, postcode } = await request.json();
        const session = await getCartSession(request, env);

        const emailCheck = validateEmail(email || '');
        if (!emailCheck.valid) return errorResponse(emailCheck.error || 'Invalid email format.', 400);

        const normalizedEmail = emailCheck.value;
        const emailHash = (await sha256Hex(normalizedEmail)).slice(0, 12);

        // Upsert abandoned_checkouts
        const existing = await env.DB.prepare(
            `SELECT id, recovery_token FROM abandoned_checkouts WHERE cart_session_id = ? LIMIT 1`
        ).bind(session.sessionId).first();

        let recoveryToken;
        if (existing) {
            recoveryToken = existing.recovery_token;
            await env.DB.prepare(`
                UPDATE abandoned_checkouts
                SET email = ?, customer_name = ?, country_code = ?, promo_code = ?,
                    phone = ?, address = ?, postcode = ?,
                    email_hash = ?, updated_at = datetime('now')
                WHERE id = ?
            `).bind(normalizedEmail, customerName || null, countryCode || null,
                   promoCode || null, phone || null, address || null, postcode || null,
                   emailHash, existing.id).run();
        } else {
            recoveryToken = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
            const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

            await env.DB.prepare(`
                INSERT INTO abandoned_checkouts
                (cart_session_id, email, customer_name, country_code, promo_code,
                 phone, address, postcode, recovery_token, email_hash, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).bind(session.sessionId, normalizedEmail, customerName || null,
                   countryCode || null, promoCode || null, phone || null, address || null,
                   postcode || null, recoveryToken, emailHash, expiresAt).run();
        }

        // Also store email-cart alias for dual-key recovery
        await env.DB.prepare(`
            INSERT OR IGNORE INTO cart_aliases (email, session_id, verified)
            VALUES (?, ?, 0)
        `).bind(normalizedEmail, session.sessionId).run();

        return appendCartCookie(jsonResponse({ success: true, recoveryToken }), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'checkout_draft_failed', error: err.message }));
        return errorResponse('Failed to save draft.', 500);
    }
}
