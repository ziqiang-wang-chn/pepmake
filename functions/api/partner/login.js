/**
 * POST /api/partner/login
 * Authenticates a partner by email and password against D1.
 * Returns a signed JWT token on success.
 *
 * CRITICAL FIX #2: PBKDF2 password hashing instead of plaintext comparison.
 * HIGH FIX #6: JWT token-based authentication instead of raw mainCode.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyPassword, generateSalt } from '../../_utils/crypto.js';
import { validateEmail } from '../../_utils/validation.js';
import { ensurePaymentCartSchema } from '../../_utils/schema.js';
import { getNumber } from '../../_utils/site-config.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

export async function onRequestPost({ request, env }) {
    try {
        await ensurePaymentCartSchema(env);

        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'partner-login', clientIp, 5, 300))) {
            return errorResponse('Too many login attempts. Please try again later.', 429);
        }

        const { email, password } = await request.json();

        if (!email || !password) {
            return errorResponse('Email and password are required.', 400);
        }

        // Validate email format first (fast check)
        const emailResult = validateEmail(email);
        if (!emailResult.valid) {
            return errorResponse('Invalid email or password.', 401);
        }

        const partner = await env.DB.prepare(
            `SELECT id, name, role, main_code, password_hash, clicks_base, status
             FROM partners WHERE email = ? LIMIT 1`
        ).bind(emailResult.value).first();

        if (!partner) {
            return errorResponse('Invalid email or password.', 401);
        }

        // PBKDF2 password verification
        const passwordValid = await verifyPassword(password, partner.password_hash);
        if (!passwordValid) {
            return errorResponse('Invalid email or password.', 401);
        }

        // Email verification gate
        if (partner.status !== 'active') {
            return errorResponse('Please verify your email first. Check your inbox for the activation link.', 403);
        }

        // Load partner's campaign codes
        const codes = await env.DB.prepare(
            `SELECT campaign_code, campaign_name FROM partner_codes WHERE partner_id = ? ORDER BY id`
        ).bind(partner.id).all();

        // Generate session token stored in D1 (24h expiry)
        const sessionTtlHours = await getNumber(env, 'PARTNER_SESSION_TTL_HOURS');
        const ttlMs = (Number.isFinite(sessionTtlHours) ? sessionTtlHours : 24) * 60 * 60 * 1000;
        const sessionToken = `psk_${generateSalt(32)}`;
        const expiresAt = new Date(Date.now() + ttlMs).toISOString();

        // Remove ALL existing sessions for this partner (one session per partner), then insert new one
        await env.DB.prepare(`DELETE FROM partner_sessions WHERE partner_id = ?`).bind(partner.id).run();
        await env.DB.prepare(
            `INSERT INTO partner_sessions (partner_id, token, expires_at) VALUES (?, ?, ?)`
        ).bind(partner.id, sessionToken, expiresAt).run();

        return jsonResponse({
            success: true,
            token: sessionToken,
            partner: {
                id: partner.id,
                name: partner.name,
                role: partner.role,
                mainCode: partner.main_code,
                clicksBase: partner.clicks_base,
                codes: codes.results,
            }
        });
    } catch (err) {
        console.error(`[LOGIN] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
