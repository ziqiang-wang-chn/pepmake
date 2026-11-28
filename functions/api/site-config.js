/**
 * GET /api/site-config
 * Returns public site configuration values for the frontend.
 * No auth required — only non-sensitive, display-level keys are exposed.
 * Payment endpoints and personal receiving accounts must never live here:
 * they are resolved server-side per order, not handed to any visitor.
 */
import { jsonResponse } from '../_utils/response.js';
import { getConfig } from '../_utils/site-config.js';

const PUBLIC_KEYS = [
    'SITE_NAME',
    'SITE_URL',
    'DEFAULT_DISCOUNT_RATE',
    'DEFAULT_COMMISSION_RATE',
    'MAX_TOTAL_ALLOCATION',
    'MAX_SINGLE_RATE',
];

export async function onRequestGet({ env }) {
    try {
        const config = {};
        for (const key of PUBLIC_KEYS) {
            config[key] = await getConfig(env, key);
        }
        return jsonResponse({ success: true, config });
    } catch (err) {
        return jsonResponse({ success: false, error: err.message }, 500);
    }
}
