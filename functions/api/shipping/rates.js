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
        const weight = Math.min(9999, Math.max(0.1, parseFloat(url.searchParams.get('weight') || '0.1') || 0.1));

        // 1. Fetch shipping rate rule from D1 for the target country
        let rateRule = await env.DB.prepare(
            `SELECT country_code, country_name, channel_name, base_weight, base_price,
                    extra_weight_unit, extra_price, free_shipping_threshold, estimated_days
             FROM shipping_rates 
             WHERE country_code = ? AND is_active = 1 
             LIMIT 1`
        ).bind(countryCode).first();

        // 2. Fallback to 'DEFAULT' global rule if country specific rule is absent
        if (!rateRule) {
            rateRule = await env.DB.prepare(
                `SELECT country_code, country_name, channel_name, base_weight, base_price,
                        extra_weight_unit, extra_price, free_shipping_threshold, estimated_days
                 FROM shipping_rates 
                 WHERE country_code = 'DEFAULT' AND is_active = 1 
                 LIMIT 1`
            ).first();
        }

        if (!rateRule) {
            // Absolute hardcoded safety fallback if database fails
            rateRule = {
                country_code: countryCode,
                country_name: 'Standard',
                channel_name: 'Standard Direct Express',
                base_weight: 0.5,
                base_price: 15.0,
                extra_weight_unit: 0.5,
                extra_price: 5.0,
                free_shipping_threshold: 300.0,
                estimated_days: '3-5 Days'
            };
        }

        // 3. Calculate Shipping Fee based on Base Weight & Incremental Unit Rules
        let shippingFee = 0;
        const threshold = rateRule.free_shipping_threshold || 300.0;
        const isFreeShipping = subtotal >= threshold;

        if (isFreeShipping) {
            shippingFee = 0.0;
        } else if (weight <= rateRule.base_weight) {
            shippingFee = rateRule.base_price;
        } else {
            const extraWeight = weight - rateRule.base_weight;
            const extraUnits = Math.ceil(extraWeight / rateRule.extra_weight_unit);
            shippingFee = rateRule.base_price + (extraUnits * rateRule.extra_price);
        }

        const calculatedFee = parseFloat(shippingFee.toFixed(2));

        return jsonResponse({
            success: true,
            countryCode,
            weight,
            subtotal,
            shippingFee: calculatedFee,
            isFreeShipping,
            freeShippingThreshold: threshold,
            amountNeededForFreeShipping: isFreeShipping ? 0 : parseFloat(Math.max(0, threshold - subtotal).toFixed(2)),
            rule: {
                countryName: rateRule.country_name,
                channelName: rateRule.channel_name,
                baseWeight: rateRule.base_weight,
                basePrice: rateRule.base_price,
                extraWeightUnit: rateRule.extra_weight_unit,
                extraPrice: rateRule.extra_price,
                estimatedDays: rateRule.estimated_days
            }
        });

    } catch (err) {
        console.error('[SHIPPING] Rate calculation error:', err.message);
        return errorResponse('Failed to calculate shipping rate.', 500);
    }
}
