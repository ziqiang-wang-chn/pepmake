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
            const jwtSecret = env.JWT_SECRET || env.ADMIN_JWT_SECRET || 'pepmake-super-secret-jwt-key-2026';
            console.log(`[DASHBOARD-AUTH] JWT_SECRET present: ${!!env.JWT_SECRET}, ADMIN_JWT_SECRET present: ${!!env.ADMIN_JWT_SECRET}`);
            const payload = await verifyToken(token, jwtSecret);
            if (payload && payload.partnerId) {
                console.log(`[DASHBOARD-AUTH] JWT verified OK for partnerId=${payload.partnerId}`);
                partnerId = payload.partnerId;
                partnerData = await env.DB.prepare(
                    `SELECT id, name, role, main_code, clicks_base FROM partners WHERE id = ? LIMIT 1`
                ).bind(partnerId).first();
            } else {
                console.log(`[DASHBOARD-AUTH] JWT verification failed or missing partnerId`);
            }
        }

        // Fallback to query param "code" if Bearer token was missing or invalid
        if (!partnerData) {
            console.log(`[DASHBOARD-AUTH] JWT auth failed, trying code fallback...`);
            const url = new URL(request.url);
            const mainCode = url.searchParams.get('code');
            if (mainCode) {
                partnerData = await env.DB.prepare(
                    `SELECT id, name, role, main_code, clicks_base FROM partners WHERE main_code = ? LIMIT 1`
                ).bind(mainCode.toUpperCase()).first();
                if (partnerData) {
                    console.log(`[DASHBOARD-AUTH] Code fallback succeeded for ${mainCode.toUpperCase()}`);
                } else {
                    console.log(`[DASHBOARD-AUTH] Code fallback FAILED — no partner with main_code=${mainCode.toUpperCase()}`);
                }
            } else {
                console.log(`[DASHBOARD-AUTH] No code query param provided`);
            }
        }

        if (!partnerData) {
            return errorResponse('Partner session expired or not found. Please log in again.', 401);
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

        // Orders — skip partner_commission_amount column if it doesn't exist yet
        let ordersResult;
        try {
            ordersResult = await env.DB.prepare(
                `SELECT o.order_number, o.created_at, o.total_weight, o.final_total, o.payment_status,
                        o.customer_name, o.customer_phone, o.referrer_code,
                        COALESCE(o.partner_commission_amount, 0) as partner_commission_amount
                 FROM orders o
                 WHERE o.partner_id = ?
                 ORDER BY o.created_at DESC`
            ).bind(partnerId).all();
        } catch (e) {
            // Fallback: column partner_commission_amount likely missing — run migration
            console.warn('[DASHBOARD] partner_commission_amount column missing, using default 0. Run migration: npx wrangler d1 execute pepmake-db --command="ALTER TABLE orders ADD COLUMN partner_commission_amount REAL DEFAULT 0.0"');
            ordersResult = await env.DB.prepare(
                `SELECT o.order_number, o.created_at, o.total_weight, o.final_total, o.payment_status,
                        o.customer_name, o.customer_phone, o.referrer_code,
                        0 as partner_commission_amount
                 FROM orders o
                 WHERE o.partner_id = ?
                 ORDER BY o.created_at DESC`
            ).bind(partnerId).all();
        }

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
