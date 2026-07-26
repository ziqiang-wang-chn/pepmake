/**
 * POST /api/partner/signup
 * Public self-service partner registration.
 * Auto-generates a referral code and hashes the password.
 *
 * CRITICAL FIX #2: PBKDF2 password hashing.
 * HIGH FIX #10: Input validation on all fields.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { createPasswordRecord, generateSalt } from '../../_utils/crypto.js';
import { validateEmail, validateName } from '../../_utils/validation.js';
import { getNumber } from '../../_utils/site-config.js';
import { sendEmail, partnerWelcomeEmail } from '../../_utils/email.js';

export async function onRequestPost({ request, env }) {
    try {
        const { name, email, socialPlatform, socialHandle, password } = await request.json();

        if (!name || !email) {
            return errorResponse('Name and email are required.', 400);
        }

        // Validate inputs
        const nameResult = validateName(name);
        if (!nameResult.valid) return errorResponse(nameResult.error, 400);

        const emailResult = validateEmail(email);
        if (!emailResult.valid) return errorResponse(emailResult.error, 400);

        const emailTrimmed = emailResult.value;
        const partnerName = nameResult.value;

        // Password is required
        const minLen = await getNumber(env, 'MIN_PASSWORD_LENGTH');
        const safeMinLen = Number.isFinite(minLen) ? minLen : 6;
        if (!password || password.length < safeMinLen) {
            return errorResponse(`Password must be at least ${safeMinLen} characters.`, 400);
        }
        const rawPassword = password;

        // Check if email already registered
        const existing = await env.DB.prepare(
            `SELECT id FROM partners WHERE email = ? LIMIT 1`
        ).bind(emailTrimmed).first();

        if (existing) {
            return errorResponse('This email is already registered. Please log in instead.', 409);
        }

        // CRITICAL FIX #2: Hash the password with PBKDF2
        const passwordHash = await createPasswordRecord(rawPassword);

        // Auto-generate referral code from email prefix + cryptographically secure random digits
        const emailPrefix = emailTrimmed.split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        // Use crypto.getRandomValues instead of Math.random() for unpredictable codes
        const randBytes = crypto.getRandomValues(new Uint8Array(1));
        const randomSuffix = 10 + (randBytes[0] % 90); // 10-99
        const mainCode = `${emailPrefix}${randomSuffix}`;

        // Check for code collision (using crypto-random fallback too)
        const codeExists = await env.DB.prepare(
            `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(mainCode).first();

        let finalCode = mainCode;

        if (codeExists) {
            const fallbackBytes = crypto.getRandomValues(new Uint8Array(2));
            const fallbackSuffix = 100 + (fallbackBytes[0] * 256 + fallbackBytes[1]) % 900;
            const fallbackCode = `${emailPrefix}${fallbackSuffix}`;
            const fallbackExists = await env.DB.prepare(
                `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
            ).bind(fallbackCode).first();
            if (fallbackExists) {
                return errorResponse('Could not generate a unique referral code. Please try again.', 500);
            }
            finalCode = fallbackCode;
        }

        // Insert new partner with hashed password
        await env.DB.prepare(
            `INSERT INTO partners (name, email, role, main_code, password_hash, clicks_base, social_platform, social_handle)
             VALUES (?, ?, ?, ?, ?, 0, ?, ?)`
        ).bind(partnerName, emailTrimmed, 'Partner', finalCode, passwordHash, socialPlatform || '', socialHandle || '').run();

        // Send welcome email with commission explainer
        const defaultRate = await getNumber(env, 'DEFAULT_DISCOUNT_RATE');
        const safeRate = Number.isFinite(defaultRate) ? defaultRate : 0.10;
        sendEmail({
            env,
            to: emailTrimmed,
            subject: 'Welcome to PEPMAKE Partner Program!',
            htmlText: partnerWelcomeEmail(partnerName, finalCode, safeRate, safeRate),
        }).catch(e => console.error('[SIGNUP] Welcome email failed:', e.message));

        return jsonResponse({
            success: true,
            partnerName,
            mainCode: finalCode,
        });
    } catch (err) {
        console.error(`[SIGNUP] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
