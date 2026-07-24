import { jsonResponse, errorResponse } from '../../_utils/response.js';

function computeEmailHash(email) {
    const encoder = new TextEncoder();
    return crypto.subtle.digest('SHA-256', encoder.encode(email.toLowerCase().trim()))
        .then(buf => Array.from(new Uint8Array(buf))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('')
            .slice(0, 12));
}

export async function onRequestPost({ request, env }) {
    try {
        const { sessionId, email, customerName, countryCode, promoCode } = await request.json();

        if (!sessionId) return errorResponse('sessionId is required.', 400);
        if (!email) return errorResponse('email is required.', 400);

        const normalizedEmail = email.toLowerCase().trim();
        const emailHash = await computeEmailHash(normalizedEmail);

        // Upsert abandoned_checkouts
        const existing = await env.DB.prepare(
            `SELECT id, recovery_token FROM abandoned_checkouts WHERE cart_session_id = ? LIMIT 1`
        ).bind(sessionId).first();

        let recoveryToken;
        if (existing) {
            recoveryToken = existing.recovery_token;
            await env.DB.prepare(`
                UPDATE abandoned_checkouts
                SET email = ?, customer_name = ?, country_code = ?, promo_code = ?,
                    email_hash = ?, updated_at = datetime('now')
                WHERE id = ?
            `).bind(normalizedEmail, customerName || null, countryCode || null,
                   promoCode || null, emailHash, existing.id).run();
        } else {
            recoveryToken = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
            const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

            await env.DB.prepare(`
                INSERT INTO abandoned_checkouts
                (cart_session_id, email, customer_name, country_code, promo_code,
                 recovery_token, email_hash, expires_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).bind(sessionId, normalizedEmail, customerName || null,
                   countryCode || null, promoCode || null,
                   recoveryToken, emailHash, expiresAt).run();
        }

        // Also store email-cart alias for dual-key recovery
        await env.DB.prepare(`
            INSERT OR IGNORE INTO cart_aliases (email, session_id, verified)
            VALUES (?, ?, 0)
        `).bind(normalizedEmail, sessionId).run();

        return jsonResponse({ success: true, recoveryToken });
    } catch (err) {
        console.error(`[SAVE-DRAFT] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to save draft.', 500, err.message);
    }
}
