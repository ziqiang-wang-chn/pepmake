/**
 * POST /api/contact/partner-request
 * Customer requests contact with a regional partner.
 *
 * The request is stored with status 'pending'. NO contact details are exposed
 * in responses, and NO email is sent here — a staff member reviews the request
 * in the admin panel and confirms it, which triggers the partner notification.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { validateEmail } from '../../_utils/validation.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

const CONTACT_TYPES = ['whatsapp', 'telegram'];

function cleanContactValue(value) {
    return String(value || '')
        .replace(/[^\d+\s()-]/g, '')
        .trim()
        .slice(0, 30);
}

export async function onRequestPost({ request, env }) {
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'partner-request-ip', clientIp, 5, 600))) {
            return errorResponse('Too many requests. Please try again later.', 429);
        }

        const body = await request.json();
        // Honeypot: bots fill hidden fields
        if (body.website && body.website.length > 0) {
            return jsonResponse({ success: true, message: 'Request received.' });
        }

        const partnerId = String(body.partnerId || body.partner_id || '').trim().slice(0, 100);
        const name = String(body.name || '').trim().slice(0, 150);
        const email = String(body.email || '').trim().toLowerCase();
        const contactType = CONTACT_TYPES.includes(body.contactType) ? body.contactType : 'whatsapp';
        const contactValue = cleanContactValue(body.contactValue);
        const country = String(body.country || '').trim().slice(0, 80) || null;
        const requirement = String(body.requirement || '').trim().slice(0, 2000);

        const emailCheck = validateEmail(email);
        if (!emailCheck.valid) return errorResponse('Invalid email address.', 400);
        if (!name || name.length < 2) return errorResponse('Name is required.', 400);
        if (!contactValue || contactValue.length < 5) {
            return errorResponse('Please provide your WhatsApp or Telegram number.', 400);
        }
        if (!requirement) return errorResponse('Please describe your requirement.', 400);
        if (!partnerId) return errorResponse('Please select a partner.', 400);

        // Per-email limit: 2 requests per day
        if (!(await checkRateLimit(env, 'partner-request-email', emailCheck.value, 2, 86400))) {
            return errorResponse('You have reached the daily limit for partner contact requests.', 429);
        }

        const partner = await env.DB.prepare(
            `SELECT id FROM regional_partners WHERE id = ? AND is_active = 1 AND record_type = 'partner' LIMIT 1`
        ).bind(partnerId).first();
        if (!partner) return errorResponse('Selected partner is not available.', 404);

        await env.DB.prepare(`
            INSERT INTO partner_contact_requests
                (partner_id, customer_name, email, contact_type, contact_value, country, requirement, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
        `).bind(partnerId, name, emailCheck.value, contactType, contactValue, country, requirement).run();

        return jsonResponse({
            success: true,
            message: 'Request received. Our team will connect you with the regional partner after review.',
        });
    } catch (err) {
        console.error(`[PARTNER-REQUEST] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to submit the request. Please try again.', 500, err.message);
    }
}
