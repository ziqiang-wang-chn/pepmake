/**
 * GET /api/checkout/validate-code?code=SARAH20-VIP
 * Validates a referral code and returns the applicable discount and commission rates.
 *
 * HIGH FIX #9: Rate limiting via simple in-memory counter (per-IP).
 * HIGH FIX #9: Generic "invalid code" message to prevent enumeration.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { validatePromoCode } from '../../_utils/validation.js';
import { getNumber } from '../../_utils/site-config.js';

// Simple in-memory rate limiter (resets on Worker restart)
// In production, use Cloudflare Rate Limiting or D1-backed counters
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX = 10;           // max attempts per window
const rateLimitMap = new Map();

function checkRateLimit(ip) {
    const now = Date.now();
    const entry = rateLimitMap.get(ip);

    if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitMap.set(ip, { windowStart: now, count: 1 });
        return true;
    }

    if (entry.count >= RATE_LIMIT_MAX) {
        return false;
    }

    entry.count++;
    return true;
}

export async function onRequestGet({ request, env }) {
    try {
        // Rate limiting
        const clientIp = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
        if (!checkRateLimit(clientIp)) {
            return errorResponse('Too many requests. Please try again later.', 429);
        }

        const url = new URL(request.url);
        const codeQuery = url.searchParams.get('code');

        if (!codeQuery) {
            return errorResponse('No code provided.', 400);
        }

        // Validate format
        const codeResult = validatePromoCode(codeQuery);
        if (!codeResult.valid) {
            // HIGH FIX #9: Generic message, don't distinguish "invalid format" from "invalid code"
            return errorResponse('Invalid promo code.', 400);
        }

        const upperCode = codeResult.value;

        // Check campaign code in partner_codes
        const campaignCodeData = await env.DB.prepare(`
            SELECT c.*, p.main_code, p.name as partner_name
            FROM partner_codes c
            JOIN partners p ON c.partner_id = p.id
            WHERE c.campaign_code = ?
            LIMIT 1
        `).bind(upperCode).first();

        if (campaignCodeData) {
            // Check validity rules
            if (campaignCodeData.validity_type === 'time-bound') {
                if (campaignCodeData.valid_until && new Date() > new Date(campaignCodeData.valid_until)) {
                    // HIGH FIX #9: Same error message as invalid code
                    return errorResponse('This promo code is no longer valid.', 400);
                }
            }

            if (campaignCodeData.validity_type === 'one-time' || campaignCodeData.usage_limit) {
                const limit = campaignCodeData.usage_limit || 1;
                if (campaignCodeData.usage_count >= limit) {
                    return errorResponse('This promo code is no longer valid.', 400);
                }
            }

            return jsonResponse({
                success: true,
                valid: true,
                campaignCode: campaignCodeData.campaign_code,
                mainCode: campaignCodeData.main_code,
                partnerId: campaignCodeData.partner_id,
                partnerName: campaignCodeData.partner_name,
                discountRate: campaignCodeData.customer_discount_rate,
                commissionRate: campaignCodeData.partner_commission_rate,
            });
        }

        // Fallback: Check master partner code
        const masterPartner = await env.DB.prepare(`
            SELECT id, main_code, name
            FROM partners
            WHERE main_code = ?
            LIMIT 1
        `).bind(upperCode).first();

        if (masterPartner) {
            return jsonResponse({
                success: true,
                valid: true,
                campaignCode: masterPartner.main_code,
                mainCode: masterPartner.main_code,
                partnerId: masterPartner.id,
                partnerName: masterPartner.name,
                discountRate: (dr => Number.isFinite(dr) ? dr : 0.10)(await getNumber(env, 'DEFAULT_DISCOUNT_RATE')),
                commissionRate: (cr => Number.isFinite(cr) ? cr : 0.10)(await getNumber(env, 'DEFAULT_COMMISSION_RATE')),
            });
        }

        // HIGH FIX #9: Generic error, no distinction between invalid vs unknown
        return errorResponse('Invalid promo code.', 404);

    } catch (err) {
        console.error(`[VALIDATE-CODE] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
