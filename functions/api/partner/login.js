/**
 * POST /api/partner/login
 * Authenticates a partner by email and password against D1.
 * Returns a signed JWT token on success.
 *
 * CRITICAL FIX #2: PBKDF2 password hashing instead of plaintext comparison.
 * HIGH FIX #6: JWT token-based authentication instead of raw mainCode.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyPassword, createToken } from '../../_utils/crypto.js';
import { validateEmail } from '../../_utils/validation.js';

export async function onRequestPost({ request, env }) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return errorResponse('Email and password are required.', 400);
        }

        // Validate email format first (fast check)
        const emailResult = validateEmail(email);
        if (!emailResult.valid) {
            return errorResponse('Invalid email or password.', 401);
        }

        // Check JWT_SECRET is configured BEFORE expensive password hash
        // This prevents timing leaks and wasted PBKDF2 computation
        const jwtSecret = env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('[LOGIN] JWT_SECRET environment variable is not set');
            return errorResponse('Authentication service is temporarily unavailable.', 503);
        }

        const partner = await env.DB.prepare(
            `SELECT id, name, role, main_code, password_hash, clicks_base
             FROM partners WHERE email = ? LIMIT 1`
        ).bind(emailResult.value).first();

        if (!partner) {
            return errorResponse('Invalid email or password.', 401);
        }

        // CRITICAL FIX #2: PBKDF2 password verification
        const passwordValid = await verifyPassword(password, partner.password_hash);
        if (!passwordValid) {
            return errorResponse('Invalid email or password.', 401);
        }

        // Load partner's campaign codes
        const codes = await env.DB.prepare(
            `SELECT campaign_code, campaign_name FROM partner_codes WHERE partner_id = ? ORDER BY id`
        ).bind(partner.id).all();

        const token = await createToken(
            {
                sub: partner.id.toString(),
                partnerId: partner.id,
                mainCode: partner.main_code,
                name: partner.name,
                role: partner.role,
            },
            jwtSecret
        );

        return jsonResponse({
            success: true,
            token,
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
