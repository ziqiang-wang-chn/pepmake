/**
 * GET /api/admin/partners
 * Returns all partner accounts with aggregated commission, orders, and store credit.
 * Single-query optimization: JOIN + GROUP BY replaces per-partner N+1 queries.
 *
 * SECURITY: JWT admin auth required.
 * PRIVACY: Partner email is partially masked.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';

function maskEmail(email) {
    if (!email || !email.includes('@')) return email;
    const [local, domain] = email.split('@');
    if (local.length <= 2) return `${local[0]}***@${domain}`;
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export async function onRequestGet({ request, env }) {
    try {
        // ---- AUTH GUARD ----
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) {
            return errorResponse(auth.error, 401);
        }

        // Single query: aggregate commission + deductions per partner (no N+1)
        const rows = await env.DB.prepare(`
            SELECT
                p.id, p.name, p.email, p.main_code, p.role, p.created_at,
                COALESCE(SUM(CASE WHEN o.payment_status IN ('Paid','Completed','Shipped')
                              THEN o.partner_commission_amount ELSE 0 END), 0) AS total_earned,
                COUNT(CASE WHEN o.payment_status IN ('Paid','Completed','Shipped')
                       THEN o.id END) AS total_orders,
                COALESCE((SELECT SUM(d2.amount) FROM partner_deductions d2 WHERE d2.partner_id = p.id), 0) AS total_deducted
            FROM partners p
            LEFT JOIN orders o ON o.partner_id = p.id
            GROUP BY p.id
            ORDER BY p.id ASC
        `).all();

        const partners = (rows.results || []).map(p => ({
            id: p.id,
            name: p.name,
            email: maskEmail(p.email),
            main_code: p.main_code,
            role: p.role,
            created_at: p.created_at,
            totalOrders: p.total_orders,
            totalEarned: p.total_earned,
            totalDeducted: p.total_deducted,
            storeCreditBalance: Math.max(0, p.total_earned - p.total_deducted),
            withdrawalPolicy: 'Store Credit Offset Only (Non-withdrawable as USDT)',
        }));

        return jsonResponse({ success: true, partners });

    } catch (err) {
        console.error('[ADMIN-PARTNERS] Error:', err.message);
        return errorResponse('Failed to fetch partners data.', 500);
    }
}
