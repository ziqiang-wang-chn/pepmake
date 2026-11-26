import { jsonResponse, errorResponse } from '../_utils/response.js';
import { maskPhone } from './regional-partners/index.js';
import { mapLocations } from '../../src/data/mapLocations.js';

export async function onRequestGet({ env }) {
    try {
        const { results } = await env.DB.prepare(`
            SELECT id, name, UPPER(TRIM(code)) AS code, region, description, phone,
                   languages, record_type, feedback_id
            FROM regional_partners
            WHERE is_active = 1 AND show_on_map = 1
            ORDER BY sort_order ASC, id ASC
        `).all();

        const records = results
            .filter(record => Object.hasOwn(mapLocations, record.code))
            .map(record => ({ ...record, phone: maskPhone(record.phone) }));
        return jsonResponse({ success: true, records }, 200, env);
    } catch (error) {
        console.error('[CUSTOMER-MAP]', error.message);
        return errorResponse('Failed to load map records.', 500);
    }
}
