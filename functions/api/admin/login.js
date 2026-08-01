/**
 * POST /api/admin/login
 * Admin authentication endpoint with SuperAdmin role check.
 * Uses JWT tokens (HMAC-SHA256) — no hardcoded defaults, no predictable tokens.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { createToken } from '../../_utils/crypto.js';
import { getNumber } from '../../_utils/site-config.js';

// Rate limiter — defaults from site config
let LOGIN_WINDOW = 5 * 60_000;
let LOGIN_MAX = 5;
let _configLoaded = false;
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
        // Load rate-limit config once
        if (!_configLoaded) {
            const winMin = await getNumber(env, 'LOGIN_RATE_WINDOW_MINUTES');
            const max = await getNumber(env, 'LOGIN_RATE_MAX');
            LOGIN_WINDOW = (Number.isFinite(winMin) ? winMin : 5) * 60_000;
            LOGIN_MAX = Number.isFinite(max) ? max : 5;
            _configLoaded = true;
        }

        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!checkLoginRate(clientIp)) {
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

        if (superAdminPassword && password === superAdminPassword) {
            isSuperAdmin = true;
        } else if (password === adminPassword) {
            isSuperAdmin = false;
        } else {
            // Delay to slow brute force
            await new Promise(r => setTimeout(r, 800));
            return errorResponse('Invalid password.', 401);
        }

        // Generate signed JWT (expiry from site config)
        const ttl = await getNumber(env, 'ADMIN_JWT_TTL');
        const safeTtl = Number.isFinite(ttl) ? ttl : 1800;
        const token = await createToken(
            {
                sub: 'admin',
                isAdmin: true,
                isSuperAdmin,
                role: isSuperAdmin ? 'super_admin' : 'admin',
            },
            adminJwtSecret,
            safeTtl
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
