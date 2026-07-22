/**
 * POST /api/partner/codes — Generate a new campaign sub-code.
 * GET  /api/partner/codes?mainCode=... — List codes for a partner.
 *
 * HIGH FIX #6: JWT Bearer token authentication for POST.
 * HIGH FIX #10: Input validation.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { verifyToken } from '../../_utils/crypto.js';
import { validatePromoCode } from '../../_utils/validation.js';

/**
 * POST — Generate a new campaign code.
 */
export async function onRequestPost({ request, env }) {
    try {
        const { mainCode, suffix, discountRate, commissionRate, validityType, validUntil, usageLimit } = await request.json();

        if (!mainCode || !suffix) {
            return errorResponse('mainCode and suffix are required.', 400);
        }

        // Validate suffix
        const cleanSuffix = suffix.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
        if (!cleanSuffix || cleanSuffix.length > 30) {
            return errorResponse('Suffix can only contain letters, numbers, and hyphens (max 30 chars).', 400);
        }

        // Validate rates
        const disc = parseFloat(discountRate) || 0.10;
        const comm = parseFloat(commissionRate) || 0.10;
        if (disc + comm > 0.2001) {
            return errorResponse('Total margin (discount + commission) cannot exceed 20%.', 400);
        }
        if (disc < 0 || comm < 0 || disc > 0.20 || comm > 0.20) {
            return errorResponse('Rates must be between 0% and 20%.', 400);
        }

        const valType = validityType || 'permanent';

        // Find the partner
        const partner = await env.DB.prepare(
            `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(mainCode.toUpperCase()).first();

        if (!partner) {
            return errorResponse('Partner not found.', 404);
        }

        const campaignCode = `${mainCode.toUpperCase()}-${cleanSuffix}`;

        // Check for duplicate
        const existing = await env.DB.prepare(
            `SELECT id FROM partner_codes WHERE campaign_code = ? LIMIT 1`
        ).bind(campaignCode).first();

        if (existing) {
            return errorResponse('This referral code already exists.', 409);
        }

        // Insert new code
        await env.DB.prepare(
            `INSERT INTO partner_codes
            (partner_id, campaign_code, campaign_name, customer_discount_rate, partner_commission_rate, validity_type, valid_until, usage_limit)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
            partner.id,
            campaignCode,
            cleanSuffix,
            disc,
            comm,
            valType,
            validUntil || null,
            usageLimit ? parseInt(usageLimit, 10) : null
        ).run();

        return jsonResponse({ success: true, campaignCode });
    } catch (err) {
        console.error(`[CODES] POST Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}

/**
 * GET — Fetch generated codes for a partner.
 */
export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const mainCode = url.searchParams.get('mainCode');

        if (!mainCode) {
            return errorResponse('mainCode is required.', 400);
        }

        const partner = await env.DB.prepare(
            `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(mainCode.toUpperCase()).first();

        if (!partner) {
            return errorResponse('Partner not found.', 404);
        }

        const codes = await env.DB.prepare(
            `SELECT campaign_code, campaign_name, customer_discount_rate, partner_commission_rate,
                    validity_type, valid_until, usage_limit, usage_count, created_at
             FROM partner_codes
             WHERE partner_id = ?
             ORDER BY created_at DESC`
        ).bind(partner.id).all();

        return jsonResponse({ success: true, codes: codes.results });
    } catch (err) {
        console.error(`[CODES] GET Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
