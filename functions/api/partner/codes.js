/**
 * POST /api/partner/codes — Generate a new campaign sub-code.
 * GET  /api/partner/codes?mainCode=... — List codes for a partner.
 *
 * HIGH FIX #6: JWT Bearer token authentication for POST.
 * HIGH FIX #10: Input validation.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { getNumber } from '../../_utils/site-config.js';

/**
 * Authenticates a partner via their session token (Bearer psk_...),
 * the same mechanism used by the partner dashboard.
 */
async function authenticatePartner(env, request) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7);
    if (!token.startsWith('psk_')) return null;
    return env.DB.prepare(`
        SELECT ps.partner_id, p.id, p.name, p.role, p.main_code, p.status
        FROM partner_sessions ps
        JOIN partners p ON p.id = ps.partner_id
        WHERE ps.token = ? AND ps.expires_at > datetime('now')
        LIMIT 1
    `).bind(token).first();
}

/**
 * POST — Generate a new campaign code.
 */
export async function onRequestPost({ request, env }) {
    try {
        const auth = await authenticatePartner(env, request);
        if (!auth) return errorResponse('Authentication required.', 401);
        if (auth.status !== 'active') return errorResponse('Partner account is not active.', 403);

        const { mainCode, suffix, discountRate, commissionRate, validityType, validUntil, usageLimit } = await request.json();

        if (!mainCode || !suffix) {
            return errorResponse('mainCode and suffix are required.', 400);
        }

        // Validate suffix
        const cleanSuffix = suffix.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
        if (!cleanSuffix || cleanSuffix.length > 30) {
            return errorResponse('Suffix can only contain letters, numbers, and hyphens (max 30 chars).', 400);
        }

        // Validate rates (from site config). Discount and commission are independent:
        // 0 is a legitimate value (e.g. 15% commission / 0% discount), so never
        // fall back to a default just because the number is falsy.
        const defaultDiscount = await getNumber(env, 'DEFAULT_DISCOUNT_RATE');
        const defaultCommission = await getNumber(env, 'DEFAULT_COMMISSION_RATE');
        const maxTotal = await getNumber(env, 'MAX_TOTAL_ALLOCATION');
        const maxSingle = await getNumber(env, 'MAX_SINGLE_RATE');
        const safeDiscDefault = Number.isFinite(defaultDiscount) ? defaultDiscount : 0.10;
        const safeCommDefault = Number.isFinite(defaultCommission) ? defaultCommission : 0.05;
        const safeMaxTotal = Number.isFinite(maxTotal) ? maxTotal : 0.15;
        const safeMaxSingle = Number.isFinite(maxSingle) ? maxSingle : 0.20;
        const toRate = (raw, fallback) => {
            if (raw === undefined || raw === null || raw === '') return fallback;
            const value = Number(raw);
            return Number.isFinite(value) ? value : fallback;
        };
        const disc = toRate(discountRate, safeDiscDefault);
        const comm = toRate(commissionRate, safeCommDefault);
        if (disc + comm > safeMaxTotal + 0.0001) {
            return errorResponse(`Total margin (discount + commission) cannot exceed ${Math.round(safeMaxTotal * 100)}%.`, 400);
        }
        if (disc < 0 || comm < 0 || disc > safeMaxSingle || comm > safeMaxSingle) {
            return errorResponse(`Rates must be between 0% and ${Math.round(safeMaxSingle * 100)}%.`, 400);
        }

        const valType = validityType || 'permanent';

        // Find the partner
        const partner = await env.DB.prepare(
            `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(mainCode.toUpperCase()).first();

        if (!partner) {
            return errorResponse('Partner not found.', 404);
        }
        if (partner.id !== auth.id) {
            return errorResponse('You can only create codes for your own partner account.', 403);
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
 * DELETE — Remove a campaign code.
 */
export async function onRequestDelete({ request, env }) {
    try {
        const auth = await authenticatePartner(env, request);
        if (!auth) return errorResponse('Authentication required.', 401);

        const { campaignCode } = await request.json();
        if (!campaignCode) {
            return errorResponse('campaignCode is required.', 400);
        }

        const owner = await env.DB.prepare(
            `SELECT partner_id FROM partner_codes WHERE campaign_code = ? LIMIT 1`
        ).bind(campaignCode.toUpperCase()).first();
        if (!owner) return errorResponse('Campaign code not found.', 404);
        if (owner.partner_id !== auth.id) {
            return errorResponse('You can only delete your own campaign codes.', 403);
        }

        await env.DB.prepare(
            `DELETE FROM partner_codes WHERE campaign_code = ?`
        ).bind(campaignCode.toUpperCase()).run();

        return jsonResponse({ success: true });
    } catch (err) {
        console.error(`[CODES] DELETE Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}

/**
 * GET — Fetch generated codes for a partner.
 */
export async function onRequestGet({ request, env }) {
    try {
        const auth = await authenticatePartner(env, request);
        if (!auth) return errorResponse('Authentication required.', 401);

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
        if (partner.id !== auth.id) {
            return errorResponse('You can only list your own campaign codes.', 403);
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
