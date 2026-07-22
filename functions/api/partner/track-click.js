/**
 * POST /api/partner/track-click
 * Logs partner referral traffic clicks into Cloudflare D1 (traffic_clicks table).
 * Body: { refCode }
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { validatePromoCode } from '../../_utils/validation.js';

export async function onRequestPost({ request, env }) {
    try {
        const { refCode } = await request.json();

        if (!refCode) {
            return errorResponse('No refCode provided.', 400);
        }

        // Validate format
        const codeResult = validatePromoCode(refCode);
        if (!codeResult.valid) {
            return errorResponse('Invalid code format.', 400);
        }

        const upperCode = codeResult.value;
        let partnerId = null;
        let campaignCode = upperCode;

        // Check partner_codes first
        const codeRecord = await env.DB.prepare(`
            SELECT partner_id, campaign_code FROM partner_codes WHERE campaign_code = ? LIMIT 1
        `).bind(upperCode).first();

        if (codeRecord) {
            partnerId = codeRecord.partner_id;
            campaignCode = codeRecord.campaign_code;
        } else {
            // Check master partners table
            const partnerRecord = await env.DB.prepare(`
                SELECT id, main_code FROM partners WHERE main_code = ? LIMIT 1
            `).bind(upperCode).first();

            if (partnerRecord) {
                partnerId = partnerRecord.id;
                campaignCode = partnerRecord.main_code;
            }
        }

        if (!partnerId) {
            // Don't reveal whether the code is a valid partner code
            return errorResponse('Invalid referral code.', 404);
        }

        // Extract client IP & User Agent
        const visitorIp = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '127.0.0.1';
        const userAgent = (request.headers.get('User-Agent') || '').slice(0, 255);

        // Insert click record
        await env.DB.prepare(`
            INSERT INTO traffic_clicks (partner_id, campaign_code, visitor_ip, user_agent)
            VALUES (?, ?, ?, ?)
        `).bind(partnerId, campaignCode, visitorIp, userAgent).run();

        return jsonResponse({
            success: true,
            message: 'Click tracked.',
        });

    } catch (err) {
        console.error(`[TRACK-CLICK] Error: ${err.message}`, err.stack);
        return errorResponse('An unexpected error occurred.', 500, err.message);
    }
}
