/**
 * GET /api/admin/product-costs
 * Returns all product specs with prices and costs for profit calculation.
 * SECURITY: JWT admin auth required (super admin for costs).
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin, requireSuperAdmin } from '../../_utils/admin-auth.js';
import { getNumber } from '../../_utils/site-config.js';

export async function onRequestGet({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const specs = await env.DB.prepare(`
            SELECT ps.id, ps.product_id, ps.specification, ps.unit_price,
                   COALESCE(ps.cost_rmb, 0) as cost_rmb,
                   p.name as product_name, p.abbreviation
            FROM product_specs ps
            JOIN products p ON p.id = ps.product_id
            ORDER BY p.abbreviation, ps.specification
        `).all();

        const exchRate = await getNumber(env, 'EXCHANGE_RATE_USD_RMB');
        return jsonResponse({
            success: true,
            specs: specs.results || [],
            exchangeRate: Number.isFinite(exchRate) ? exchRate : 6.75
        });
    } catch (err) {
        console.error('[ADMIN-PRODUCT-COSTS] Error:', err.message);
        return errorResponse('Failed to fetch product costs.', 500);
    }
}

export async function onRequestPost({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);
        const superCheck = requireSuperAdmin(auth);
        if (!superCheck.allowed) return errorResponse(superCheck.error, 403);

        const { specId, costRmb } = await request.json();
        if (!specId) return errorResponse('specId is required.', 400);

        await env.DB.prepare(
            `UPDATE product_specs SET cost_rmb = ? WHERE id = ?`
        ).bind(Math.max(0, parseFloat(costRmb) || 0), parseInt(specId)).run();

        return jsonResponse({ success: true, message: 'Cost updated.' });
    } catch (err) {
        console.error('[ADMIN-PRODUCT-COSTS] Error:', err.message);
        return errorResponse('Failed to update product cost.', 500);
    }
}
