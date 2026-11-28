import { quoteShipping } from '../../_utils/shipping.js';
/**
 * GET /api/shipping/rates?country=US&subtotal=150&weight=1.2
 * Returns dynamic shipping rate rules and calculates precise shipping fees from Cloudflare D1.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        // Validate inputs — enforce length limits and reasonable ranges
        let countryCode = (url.searchParams.get('country') || 'US').toUpperCase().trim();
        // Cap country code to 2 alphabetic characters (ISO 3166-1 alpha-2)
        if (!/^[A-Z]{2}$/.test(countryCode)) {
            countryCode = 'US';
        }
        const subtotal = Math.min(999999, Math.max(0, parseFloat(url.searchParams.get('subtotal') || '0') || 0));
        const weight = Math.min(9999, Math.max(0, parseFloat(url.searchParams.get('weight') || '0.1') || 0.1));

        const { cents, rule: rateRule } = await quoteShipping(env, countryCode, weight);

        return jsonResponse({
            success: true,
            countryCode,
            weight,
            subtotal,
            shippingFee: cents / 100,
            isFreeShipping: false,
            freeShippingThreshold: null,
            amountNeededForFreeShipping: null,
            rule: rateRule ? {
                countryName: rateRule.country_name,
                channelName: rateRule.channel_name,
                baseWeight: rateRule.base_weight,
                basePrice: rateRule.base_price,
                extraWeightUnit: rateRule.extra_weight_unit,
                extraPrice: rateRule.extra_price,
                estimatedDays: rateRule.estimated_days
            } : null
        });

    } catch (err) {
        console.error('[SHIPPING] Rate calculation error:', err.message);
        return errorResponse('Failed to calculate shipping rate.', 500);
    }
}
