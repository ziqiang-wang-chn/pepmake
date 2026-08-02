/**
 * GET /api/site-config
 * Returns public site configuration values for the frontend.
 * No auth required — only non-sensitive keys are exposed.
 */
import { jsonResponse } from '../_utils/response.js';
import { getConfig } from '../_utils/site-config.js';

const PUBLIC_KEYS = [
    'DEFAULT_DISCOUNT_RATE',
    'DEFAULT_COMMISSION_RATE',
    'MAX_TOTAL_ALLOCATION',
    'MAX_SINGLE_RATE',
    'EXCHANGE_RATE_USD_RMB',
    'SITE_NAME',
    'PAYPAL_ACCOUNT',
    'WISE_PAY_LINK',
    'WISE_ACCOUNT_HOLDER',
    'WISE_IBAN',
    'WISE_BIC',
];

export async function onRequestGet({ request, env }) {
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
