/**
 * POST /api/partner/signup
 * Public self-service partner registration.
 * Auto-generates a referral code and hashes the password.
 *
 * CRITICAL FIX #2: PBKDF2 password hashing.
 * HIGH FIX #10: Input validation on all fields.
 * SECURITY: New partners start in 'pending' status and must verify their email
 * before their referral code becomes active (blocks mass account creation,
 * email bombing and commission fraud via unverified accounts).
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { createPasswordRecord, generateSalt } from '../../_utils/crypto.js';
import { validateEmail, validateName } from '../../_utils/validation.js';
import { getNumber } from '../../_utils/site-config.js';
import { sendEmail, partnerWelcomeEmail } from '../../_utils/email.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

export async function onRequestPost({ request, env }) {
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'partner-signup', clientIp, 5, 600))) {
            return errorResponse('Too many registration attempts. Please try again later.', 429);
        }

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

        // Insert new partner with hashed password (email verification required)
        const verificationToken = generateSalt(32);
        const defaultRate = await getNumber(env, 'DEFAULT_DISCOUNT_RATE');
        const safeRate = Number.isFinite(defaultRate) ? defaultRate : 0.10;
        await env.DB.prepare(
            `INSERT INTO partners (name, email, role, main_code, password_hash, clicks_base, social_platform, social_handle, status, verification_token)
             VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'pending', ?)`
        ).bind(partnerName, emailTrimmed, 'Partner', finalCode, passwordHash, socialPlatform || '', socialHandle || '', verificationToken).run();

        // Send verification email with activation link
        const verifyUrl = `${new URL(request.url).origin}/api/partner/verify?token=${encodeURIComponent(verificationToken)}`;
        const verifyHtml = `
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#0f172a;color:#e2e8f0;border:1px solid #1e293b;border-radius:12px;padding:32px;">
                <h2 style="color:#fff;margin:0 0 12px;">Confirm your email</h2>
                <p style="line-height:1.6;color:#cbd5e1;">Hi ${escapeHtml(partnerName)}, please confirm your email address to activate your PEPMAKE partner referral code (<strong style="color:#10b981;">${escapeHtml(finalCode)}</strong>).</p>
                <div style="text-align:center;margin:24px 0;">
                    <a href="${verifyUrl}" style="background:#10b981;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:bold;display:inline-block;">Activate my partner account</a>
                </div>
                <p style="font-size:12px;color:#94a3b8;">If you didn't register, you can ignore this email. The link expires in 24 hours.</p>
            </div>`;
        const sendPromise = sendEmail({
            env,
            to: emailTrimmed,
            subject: 'Confirm your PEPMAKE partner email',
            htmlText: verifyHtml,
        }).catch(e => console.error('[SIGNUP] Verification email failed:', e.message));

        // Send welcome email (with commission explainer) only after verification succeeds.
        sendPromise.then((res) => {
            if (res && res.success) {
                return sendEmail({
                    env,
                    to: emailTrimmed,
                    subject: 'Welcome to PEPMAKE Partner Program!',
                    htmlText: partnerWelcomeEmail(partnerName, finalCode, safeRate, safeRate),
                }).catch(e => console.error('[SIGNUP] Welcome email failed:', e.message));
            }
            return null;
        }).catch(e => console.error('[SIGNUP] Post-verification email chain failed:', e.message));

        return jsonResponse({
            success: true,
            partnerName,
            pendingVerification: true,
            message: 'Verification email sent. Please confirm your email before logging in.',
        });
    } catch (err) {
        console.error(`[SIGNUP] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred. Please try again.', 500, err.message);
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
