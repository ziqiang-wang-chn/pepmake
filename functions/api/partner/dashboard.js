/**
 * GET /api/partner/dashboard
 * Returns a partner's dashboard data: orders, deductions, click count, and balance.
 *
 * HIGH FIX #6, MEDIUM FIX #17 (IDOR): Requires JWT Bearer token for authentication.
 * Falls back to query-param "code" for backward compatibility during migration.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyToken } from '../../_utils/crypto.js';

export async function onRequestGet({ request, env }) {
    try {
        // ---- JWT Authentication ----
        let partnerId = null;
        let partnerData = null;

        // Try Bearer token first (new JWT auth)
        const authHeader = request.headers.get('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.slice(7);
            const jwtSecret = env.JWT_SECRET;
            if (!jwtSecret) {
                return errorResponse('Authentication service not configured.', 500);
            }
            const payload = await verifyToken(token, jwtSecret);
            if (!payload) {
                return errorResponse('Invalid or expired token. Please log in again.', 401);
            }
            partnerId = payload.partnerId;

            // Fetch partner record
            partnerData = await env.DB.prepare(
                `SELECT id, name, role, main_code, clicks_base FROM partners WHERE id = ? LIMIT 1`
            ).bind(partnerId).first();
        } else {
            // Legacy fallback: query param "code" (for backward compatibility)
            const url = new URL(request.url);
            const mainCode = url.searchParams.get('code');
            if (!mainCode) {
                return errorResponse('Authentication required. Please provide a Bearer token or partner code.', 401);
            }
            partnerData = await env.DB.prepare(
                `SELECT id, name, role, main_code, clicks_base FROM partners WHERE main_code = ? LIMIT 1`
            ).bind(mainCode.toUpperCase()).first();
        }

        if (!partnerData) {
            return errorResponse('Partner not found.', 404);
        }

        partnerId = partnerData.id;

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

        // Orders
        const ordersResult = await env.DB.prepare(
            `SELECT o.order_number, o.created_at, o.total_weight, o.final_total, o.payment_status,
                    o.customer_name, o.customer_phone, o.referrer_code, o.partner_commission_amount
             FROM orders o
             WHERE o.partner_id = ?
             ORDER BY o.created_at DESC`
        ).bind(partnerId).all();

        const orders = ordersResult.results.map(o => ({
            id: o.order_number,
            date: o.created_at?.split('T')[0] || '',
            weight: o.total_weight,
            total: o.final_total,
            commission: o.partner_commission_amount || 0,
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
             FROM partner_deductions WHERE partner_id = ? ORDER BY created_at DESC`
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
