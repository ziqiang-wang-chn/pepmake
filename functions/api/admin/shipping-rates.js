/**
 * GET  /api/admin/shipping-rates - List all shipping rate rules from D1
 * POST /api/admin/shipping-rates - Create or update shipping rate rule in D1
 *
 * SECURITY: JWT admin auth required. Super admin required for modifications.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin, requireSuperAdmin } from '../../_utils/admin-auth.js';

export async function onRequestGet({ request, env }) {
    try {
        // ---- AUTH GUARD ----
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) {
            return errorResponse(auth.error, 401);
        }

        const ratesRes = await env.DB.prepare(
            `SELECT * FROM shipping_rates ORDER BY id ASC`
        ).all();

        return jsonResponse({
            success: true,
            rates: ratesRes.results || []
        });
    } catch (err) {
        console.error('[ADMIN-SHIPPING] Error:', err.message);
        return errorResponse('Failed to fetch shipping rates.', 500);
    }
}

export async function onRequestPost({ request, env }) {
    try {
        // ---- AUTH GUARD + SUPER ADMIN CHECK ----
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) {
            return errorResponse(auth.error, 401);
        }
        const superCheck = requireSuperAdmin(auth);
        if (!superCheck.allowed) {
            return errorResponse(superCheck.error, 403);
        }

        const body = await request.json();
        const { id, countryCode, countryName, channelName, baseWeight, basePrice, extraWeightUnit, extraPrice, freeShippingThreshold, estimatedDays } = body;

        if (!countryCode || !countryName || !channelName) {
            return errorResponse('Country code, country name, and channel name are required.', 400);
        }

        const code = countryCode.toUpperCase().trim();
        const name = countryName.trim();
        const channel = channelName.trim();
        const bWeight = Math.max(0.1, parseFloat(baseWeight) || 0.5);
        const bPrice = Math.max(0, parseFloat(basePrice) || 0);
        const eUnit = Math.max(0.1, parseFloat(extraWeightUnit) || 0.5);
        const ePrice = Math.max(0, parseFloat(extraPrice) || 0);
        const threshold = Math.max(0, parseFloat(freeShippingThreshold) || 300);
        const days = (estimatedDays || '3-5 Days').trim();

        if (id) {
            await env.DB.prepare(`
                UPDATE shipping_rates
                SET country_code = ?, country_name = ?, channel_name = ?, base_weight = ?, base_price = ?,
                    extra_weight_unit = ?, extra_price = ?, free_shipping_threshold = ?, estimated_days = ?
                WHERE id = ?
            `).bind(code, name, channel, bWeight, bPrice, eUnit, ePrice, threshold, days, id).run();
        } else {
            await env.DB.prepare(`
                INSERT INTO shipping_rates (country_code, country_name, channel_name, base_weight, base_price, extra_weight_unit, extra_price, free_shipping_threshold, estimated_days)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).bind(code, name, channel, bWeight, bPrice, eUnit, ePrice, threshold, days).run();
        }

        console.log(`[AUDIT] Shipping rate modified by ${auth.role}: ${code} ${name}`);

        return jsonResponse({
            success: true,
            message: `Shipping rate for ${name} (${code}) saved.`
        });

    } catch (err) {
        console.error('[ADMIN-SHIPPING] Error:', err.message);
        return errorResponse('Failed to save shipping rate.', 500);
    }
}
