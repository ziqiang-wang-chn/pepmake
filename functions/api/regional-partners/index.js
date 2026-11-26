/**
 * GET /api/regional-partners
 * Returns all active regional partners from D1, ordered by sort_order.
 */
import { jsonResponse, errorResponse, handleOptions } from '../../_utils/response.js';

export function maskPhone(phone) {
    const value = String(phone ?? '').trim();
    if (!value) return '';

    const existingMask = /(?:[•*][\s-]*)+$/;
    const hiddenTail = /(?:[\s().-]*\d){4}[\s().-]*$/;
    if (!existingMask.test(value) && !hiddenTail.test(value)) return '••••';

    const prefix = value
        .replace(existingMask.test(value) ? existingMask : hiddenTail, '')
        .replace(/[\s().-]+$/, '');

    return /^[+\d\s().-]+$/.test(prefix) && /\d/.test(prefix)
        ? prefix + ' ••••'
        : '••••';
}

export async function onRequestOptions() {
    return handleOptions();
}

export async function onRequestGet({ env }) {
    try {
        const partners = await env.DB.prepare(
            `SELECT id, name, title, code, country, region, avatar, description, caps_json, email, linkedin, phone, languages
             FROM regional_partners
             WHERE is_active = 1 AND record_type = 'partner'
             ORDER BY sort_order ASC, created_at ASC`
        ).all();

        // Send the phone display value only. Email and LinkedIn stay server-side.
        const result = partners.results.map(p => ({
            id: p.id,
            name: p.name,
            code: p.code,
            country: p.country,
            region: p.region,
            avatar: p.avatar,
            desc: p.description,
            caps: JSON.parse(p.caps_json || '[]'),
            phone: maskPhone(p.phone),
            languages: p.languages || '',
        }));

        return jsonResponse({ success: true, partners: result }, 200, env);
    } catch (err) {
        console.error(`[REGIONAL_PARTNERS] Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load regional partners.', 500, err.message, env);
    }
}
