import { jsonResponse, errorResponse } from '../../../_utils/response.js';

function computeEmailHash(email) {
    const encoder = new TextEncoder();
    return crypto.subtle.digest('SHA-256', encoder.encode(email))
        .then(buf => Array.from(new Uint8Array(buf))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('')
            .slice(0, 12));
}

export async function onRequestGet({ request, env, params }) {
    try {
        const token = params.token;
        const url = new URL(request.url);
        const emailHashParam = url.searchParams.get('v');

        if (!token) return errorResponse('Recovery token is required.', 400);

        const record = await env.DB.prepare(`
            SELECT a.*, c.items_json
            FROM abandoned_checkouts a
            JOIN carts c ON c.session_id = a.cart_session_id
            WHERE a.recovery_token = ?
              AND a.status NOT IN ('expired', 'converted')
              AND a.expires_at > datetime('now')
            LIMIT 1
        `).bind(token).first();

        if (!record) {
            return errorResponse('This recovery link has expired. Please visit our store to start a new order.', 410);
        }

        // Verify email hash if provided
        let verified = false;
        if (emailHashParam) {
            const expectedHash = await computeEmailHash(record.email);
            verified = (emailHashParam === expectedHash);
        }

        // Mark as clicked
        await env.DB.prepare(`
            UPDATE abandoned_checkouts
            SET recovery_clicked_at = datetime('now'), status = 'clicked'
            WHERE id = ?
        `).bind(record.id).run();

        const draft = verified ? {
            email: record.email,
            customerName: record.customer_name,
            countryCode: record.country_code,
            promoCode: record.promo_code,
        } : {
            promoCode: record.promo_code, // Only promo code without PII
        };

        return jsonResponse({
            success: true,
            verified,
            cartItems: JSON.parse(record.items_json || '[]'),
            draft,
            sessionId: record.cart_session_id,
        });
    } catch (err) {
        console.error(`[RESUME] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to resume checkout.', 500, err.message);
    }
}
