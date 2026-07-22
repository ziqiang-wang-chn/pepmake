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
    const adminJwtSecret = env.ADMIN_JWT_SECRET;
    if (!adminJwtSecret) {
        console.error('[ADMIN-AUTH] ADMIN_JWT_SECRET not configured');
        return { authenticated: false, error: 'Admin authentication not configured.' };
    }

    const payload = await verifyToken(token, adminJwtSecret);
    if (!payload || !payload.isAdmin) {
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
