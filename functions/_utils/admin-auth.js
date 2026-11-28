/**
 * Admin authentication guard for all /api/admin/* endpoints.
 * Verifies the JWT Bearer token against ADMIN_JWT_SECRET.
 */
import { verifyToken } from './crypto.js';

/**
 * Authenticates an admin request. Returns { authenticated, isSuperAdmin, error }.
 * Use in all admin endpoint handlers.
 */
export async function authenticateAdmin(request, env) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return { authenticated: false, error: 'Missing or invalid Authorization header.' };
    }

    const token = authHeader.slice(7);
    const adminJwtSecret = env.ADMIN_JWT_SECRET || env.JWT_SECRET;
    if (!adminJwtSecret) {
        return { authenticated: false, error: 'Admin authentication is not configured on the server.' };
    }

    const payload = await verifyToken(token, adminJwtSecret);
    // tokenType separates the admin realm from the customer realm. Both realms can
    // end up signing with JWT_SECRET when ADMIN_JWT_SECRET is not configured, so the
    // isAdmin flag alone would let any token minted with the same secret (e.g. a
    // customer session) be replayed against /api/admin/*.
    // Strict: tokens issued before this claim existed simply re-login (24h TTL).
    if (!payload || !payload.isAdmin || payload.tokenType !== 'admin') {
        return { authenticated: false, error: 'Invalid or expired admin token.' };
    }

    return {
        authenticated: true,
        isSuperAdmin: !!payload.isSuperAdmin,
        role: payload.role || 'admin',
    };
}

/**
 * Checks if the authenticated admin is a super admin.
 * Use for sensitive operations (cost data, config changes).
 */
export function requireSuperAdmin(auth) {
    if (!auth.authenticated) {
        return { allowed: false, error: 'Authentication required.' };
    }
    if (!auth.isSuperAdmin) {
        return { allowed: false, error: 'Super admin privileges required.' };
    }
    return { allowed: true };
}
