/**
 * POST /api/admin/login
 * Admin authentication endpoint with SuperAdmin role check.
 * Uses JWT tokens (HMAC-SHA256) — no hardcoded defaults, no predictable tokens.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { createToken } from '../../_utils/crypto.js';
import { getNumber } from '../../_utils/site-config.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

const ADMIN_SESSION_TTL_SECONDS = 24 * 60 * 60;

function constantTimeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let result = 0;
    for (let i = 0; i < sa.length; i++) {
        result |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return result === 0;
}

export async function onRequestPost({ request, env }) {
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        const winMin = await getNumber(env, 'LOGIN_RATE_WINDOW_MINUTES');
        const cfgMax = await getNumber(env, 'LOGIN_RATE_MAX');
        const loginWindow = (Number.isFinite(winMin) ? winMin : 5) * 60;
        const loginMax = Number.isFinite(cfgMax) ? cfgMax : 5;
        if (!(await checkRateLimit(env, 'admin-login', clientIp, loginMax, loginWindow))) {
            return errorResponse('Too many login attempts. Please try again later.', 429);
        }

        const body = await request.json();
        const password = (body.password || '').trim();

        if (!password) {
            return errorResponse('Password is required.', 400);
        }

        const adminPassword = env.ADMIN_PASSWORD;
        const superAdminPassword = env.SUPER_ADMIN_PASSWORD;
        const adminJwtSecret = env.ADMIN_JWT_SECRET || env.JWT_SECRET;

        // Security: fail closed — no hardcoded fallback credentials. Require server config.
        if (!adminJwtSecret) {
            return errorResponse('Admin authentication is not configured on the server.', 503);
        }
        if (!adminPassword && !superAdminPassword) {
            return errorResponse('Admin authentication is not configured on the server.', 503);
        }

        let isSuperAdmin = false;

        if (superAdminPassword && constantTimeEqual(password, superAdminPassword)) {
            isSuperAdmin = true;
        } else if (constantTimeEqual(password, adminPassword)) {
            isSuperAdmin = false;
        } else {
            // Delay to slow brute force
            await new Promise(r => setTimeout(r, 800));
            return errorResponse('Invalid password.', 401);
        }

        // Generate a signed JWT valid for one day. The client also enforces the
        // same expiry and returns to the login screen when it passes.
        const token = await createToken(
            {
                sub: 'admin',
                isAdmin: true,
                tokenType: 'admin',
                isSuperAdmin,
                role: isSuperAdmin ? 'super_admin' : 'admin',
            },
            adminJwtSecret,
            ADMIN_SESSION_TTL_SECONDS
        );

        return jsonResponse({
            success: true,
            token,
            isSuperAdmin,
            message: isSuperAdmin
                ? 'Super admin logged in (cost & profit panel unlocked).'
                : 'Admin logged in.'
        });

    } catch (err) {
        console.error(`[ADMIN-LOGIN] Error: ${err.message}`, err.stack);
        return errorResponse('Authentication service error.', 500, err.message);
    }
}
