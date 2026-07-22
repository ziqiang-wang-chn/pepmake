/**
 * GET /api/admin/partners
 * Returns all partner accounts, total commission earned, store credit used, and balance.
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

        const partnersRes = await env.DB.prepare(
            `SELECT p.id, p.name, p.email, p.main_code, p.role, p.created_at FROM partners p ORDER BY p.id ASC`
        ).all();

        const partners = partnersRes.results || [];

        for (const partner of partners) {
            // Earned commission
            const earnedRes = await env.DB.prepare(
                `SELECT COALESCE(SUM(partner_commission_amount), 0) as total_earned, COUNT(id) as total_orders
                 FROM orders WHERE partner_id = ? AND payment_status IN ('Paid', 'Completed', 'Shipped')`
            ).bind(partner.id).first();

            // Used store credit
            const deductedRes = await env.DB.prepare(
                `SELECT COALESCE(SUM(amount), 0) as total_deducted
                 FROM partner_deductions WHERE partner_id = ?`
            ).bind(partner.id).first();

            const totalEarned = earnedRes ? earnedRes.total_earned : 0;
            const totalDeducted = deductedRes ? deductedRes.total_deducted : 0;

            partner.totalOrders = earnedRes ? earnedRes.total_orders : 0;
            partner.totalEarned = totalEarned;
            partner.totalDeducted = totalDeducted;
            partner.storeCreditBalance = Math.max(0, totalEarned - totalDeducted);
            partner.withdrawalPolicy = 'Store Credit Offset Only (Non-withdrawable as USDT)';
            // Mask email for privacy
            partner.email = maskEmail(partner.email);
        }

        return jsonResponse({ success: true, partners });

    } catch (err) {
        console.error('[ADMIN-PARTNERS] Error:', err.message);
        return errorResponse('Failed to fetch partners data.', 500);
    }
}
