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
            SELECT a.*
            FROM abandoned_checkouts a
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
            phone: record.phone,
            address: record.address,
            postcode: record.postcode,
        } : {
            promoCode: record.promo_code, // Only promo code without PII
        };

        const itemsResult = await env.DB.prepare(`
            SELECT ci.spec_id, ci.quantity, ps.product_id, ps.specification, ps.price,
                   p.name, p.abbreviation
            FROM cart_items ci
            JOIN product_specs ps ON ps.id = ci.spec_id
            JOIN products p ON p.id = ps.product_id
            WHERE ci.cart_session_id = ?
            ORDER BY ci.created_at, ci.spec_id
        `).bind(record.cart_session_id).all();

        return jsonResponse({
            success: true,
            verified,
            cartItems: (itemsResult.results || []).map(item => ({
                specId: item.spec_id,
                spec_id: item.spec_id,
                id: item.product_id,
                name: item.name,
                spec: item.specification,
                price: Number(item.price),
                qty: Number(item.quantity),
                abbreviation: item.abbreviation || '',
                image: `/r2/product/${item.product_id}.webp`,
            })),
            draft,
        });
    } catch (err) {
        console.error(`[RESUME] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to resume checkout. Please try again.', 500, err.message);
    }
}
