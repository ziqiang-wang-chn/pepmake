/**
 * GET /api/regional-partners
 * Returns all active regional partners from D1, ordered by sort_order.
 */
import { jsonResponse, errorResponse, handleOptions } from '../../_utils/response.js';

export async function onRequestOptions() {
    return handleOptions();
}

export async function onRequestGet({ env }) {
    try {
        const partners = await env.DB.prepare(
            `SELECT id, name, title, code, country, region, avatar, description, caps_json, email, linkedin, phone, languages
             FROM regional_partners
             WHERE is_active = 1
             ORDER BY sort_order ASC, created_at ASC`
        ).all();

        // NOTE: only non-contact fields are exposed to the public. email/linkedin
        // stay in the DB and are used server-side for partner notifications only.
        const result = partners.results.map(p => ({
            id: p.id,
            name: p.name,
            code: p.code,
            country: p.country,
            region: p.region,
            avatar: p.avatar,
            desc: p.description,
            caps: JSON.parse(p.caps_json || '[]'),
            phone: p.phone || '',
            languages: p.languages || '',
        }));

        return jsonResponse({ success: true, partners: result }, 200, env);
    } catch (err) {
        console.error(`[REGIONAL_PARTNERS] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load regional partners.', 500, err.message, env);
    }
}
