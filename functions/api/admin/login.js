/**
 * POST /api/admin/login
 * Admin authentication endpoint with SuperAdmin role check.
 * Uses JWT tokens (HMAC-SHA256) — no hardcoded defaults, no predictable tokens.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { createToken } from '../../_utils/crypto.js';

// Simple in-memory rate limiter for admin login
const LOGIN_WINDOW = 5 * 60_000; // 5 min
const LOGIN_MAX = 5;
const loginRateMap = new Map();

function checkLoginRate(ip) {
    const now = Date.now();
    const e = loginRateMap.get(ip);
    if (!e || now - e.win > LOGIN_WINDOW) { loginRateMap.set(ip, { win: now, n: 1 }); return true; }
    if (e.n >= LOGIN_MAX) return false;
    e.n++;
    return true;
}

export async function onRequestPost({ request, env }) {
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!checkLoginRate(clientIp)) {
            return errorResponse('Too many login attempts. Please try again later.', 429);
        }

        const body = await request.json();
        const password = (body.password || '').trim();

        if (!password) {
            return errorResponse('Password is required.', 400);
        }

        // Read from secrets — NO hardcoded defaults
        const adminPassword = env.ADMIN_PASSWORD;
        const superAdminPassword = env.SUPER_ADMIN_PASSWORD;
        const adminJwtSecret = env.ADMIN_JWT_SECRET;

        if (!adminPassword || !adminJwtSecret) {
            console.error('[ADMIN-LOGIN] ADMIN_PASSWORD or ADMIN_JWT_SECRET not configured');
            return errorResponse('Admin authentication not configured.', 500);
        }

        let isSuperAdmin = false;

        if (superAdminPassword && password === superAdminPassword) {
            isSuperAdmin = true;
        } else if (password === adminPassword) {
            isSuperAdmin = false;
        } else {
            // Delay to slow brute force
            await new Promise(r => setTimeout(r, 800));
            return errorResponse('Invalid password.', 401);
        }

        // Generate signed JWT (30 minute expiry)
        const token = await createToken(
            {
                sub: 'admin',
                isAdmin: true,
                isSuperAdmin,
                role: isSuperAdmin ? 'super_admin' : 'admin',
            },
            adminJwtSecret,
            1800 // 30 minutes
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
