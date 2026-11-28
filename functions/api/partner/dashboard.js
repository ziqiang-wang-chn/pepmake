/**
 * GET /api/partner/dashboard
 * Returns a partner's dashboard data: orders, deductions, click count, and balance.
 *
 * HIGH FIX #6, MEDIUM FIX #17 (IDOR): Requires JWT Bearer token for authentication.
 * Falls back to query-param "code" for backward compatibility during migration.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';

async function authenticatePartner(env, request) {
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.slice(7);
        const session = await env.DB.prepare(
            `SELECT ps.partner_id, p.id, p.name, p.role, p.main_code, p.clicks_base
             FROM partner_sessions ps
             JOIN partners p ON p.id = ps.partner_id
             WHERE ps.token = ? AND ps.expires_at > datetime('now')
             LIMIT 1`
        ).bind(token).first();
        if (session) return session;
    }

    return null;
}

export async function onRequestGet({ request, env }) {
    try {
        const partnerData = await authenticatePartner(env, request);
        if (!partnerData) {
            return errorResponse('Session expired or not found. Please log in again.', 401);
        }

        const partnerId = partnerData.id;

        // ---- Fetch Data ----
        // Campaign codes
        const codesResult = await env.DB.prepare(
            `SELECT campaign_code, campaign_name FROM partner_codes WHERE partner_id = ? ORDER BY id`
        ).bind(partnerId).all();

        // Total clicks
        const clickResult = await env.DB.prepare(
            `SELECT COUNT(*) as cnt FROM traffic_clicks WHERE partner_id = ?`
        ).bind(partnerId).first();
        const totalClicks = (partnerData.clicks_base || 0) + (clickResult?.cnt || 0);

        // Orders (LIMIT 50). Rate columns come from sql/migrate-partner-antiabuse.sql;
        // fall back to the legacy projection if that migration has not run yet.
        const orderQuery = (withRates) => env.DB.prepare(
            `SELECT o.order_number, o.created_at, o.subtotal, o.shipping_fee, o.final_total, o.payment_status,
                    o.customer_name, o.customer_phone, o.referrer_code,
                    COALESCE(o.partner_commission_amount, 0) as partner_commission_amount${withRates ? `,
                    COALESCE(o.discount_amount, 0) as discount_amount,
                    COALESCE(o.partner_discount_rate, 0) as partner_discount_rate,
                    COALESCE(o.partner_commission_rate, 0) as partner_commission_rate,
                    COALESCE(o.self_referral_blocked, 0) as self_referral_blocked` : ''}
             FROM orders o
             WHERE o.partner_id = ?
             ORDER BY o.created_at DESC
             LIMIT 50`
        ).bind(partnerId).all();

        let ordersResult;
        try {
            ordersResult = await orderQuery(true);
        } catch (err) {
            console.error(JSON.stringify({ event: 'partner_dashboard_legacy_schema', error: err.message }));
            ordersResult = await orderQuery(false);
        }

        const orders = ordersResult.results.map(o => ({
            id: o.order_number,
            date: o.created_at?.split('T')[0] || '',
            subtotal: o.subtotal || 0,
            shipping: o.shipping_fee || 0,
            total: o.final_total,
            commission: o.partner_commission_amount || 0,
            // Rates are stored per order, so a later code edit cannot rewrite history.
            discount: o.discount_amount || 0,
            discountRate: o.partner_discount_rate || 0,
            commissionRate: o.partner_commission_rate || 0,
            commissionBlocked: Boolean(o.self_referral_blocked),
            status: o.payment_status,
            customerName: o.customer_name,
            customerPhone: maskPhone(o.customer_phone),  // Privacy: mask PII
            referrerCode: o.referrer_code,
        }));

        // Earned commission
        const totalEarned = orders
            .filter(o => o.status === 'Paid' || o.status === 'Completed')
            .reduce((sum, o) => sum + o.commission, 0);

        // Deductions
        const deductionsResult = await env.DB.prepare(
            `SELECT id, order_id, amount, method, status, created_at
             FROM partner_deductions WHERE partner_id = ? ORDER BY created_at DESC
             LIMIT 100`
        ).bind(partnerId).all();

        const deductions = deductionsResult.results.map(d => ({
            id: `PM-DED-${d.id}`,
            date: d.created_at?.split('T')[0] || '',
            amount: d.amount,
            method: d.method,
            status: d.status,
        }));

        const totalDeducted = deductions.reduce((sum, d) => sum + d.amount, 0);
        const availableBalance = parseFloat((totalEarned - totalDeducted).toFixed(2));

        return jsonResponse({
            success: true,
            partner: {
                id: partnerData.id,
                name: partnerData.name,
                role: partnerData.role,
                mainCode: partnerData.main_code,
                codes: codesResult.results,
                totalClicks,
                totalEarned: parseFloat(totalEarned.toFixed(2)),
                totalDeducted: parseFloat(totalDeducted.toFixed(2)),
                availableBalance,
            },
            orders,
            deductions,
        });
    } catch (err) {
        console.error(`[DASHBOARD] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}

/**
 * Mask phone number: +1***-****-0199
 */
function maskPhone(phone) {
    if (!phone || phone === 'N/A') return phone;
    const cleaned = phone.replace(/[\s\-().]/g, '');
    if (cleaned.length >= 7) {
        const prefix = cleaned.slice(0, 3);
        const suffix = cleaned.slice(-4);
        const masked = '*'.repeat(Math.min(cleaned.length - 7, 4));
        return `${prefix}${masked}${suffix}`;
    }
    return '***' + cleaned.slice(-3);
}
