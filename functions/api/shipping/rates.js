import { quoteShipping } from '../../_utils/shipping.js';
/**
 * GET /api/shipping/rates?country=US&subtotal=150&weight=1.2
 * Returns dynamic shipping rate rules and calculates precise shipping fees from Cloudflare D1.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';

export async function onRequestGet({ request, env }) {
    try {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'shipping-rate', ip, 120, 60))) {
            return new Response(JSON.stringify({ success: false, error: 'Too many shipping requests. Please slow down.' }), {
                status: 429,
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-store',
                    'Retry-After': '60',
                },
            });
        }

        const url = new URL(request.url);
        // Validate inputs — enforce length limits and reasonable ranges
        let countryCode = (url.searchParams.get('country') || 'US').toUpperCase().trim();
        // Cap country code to ISO 3166-1 alpha-2, keeping the manual-quote sentinel.
        if (countryCode !== 'OTHER' && !/^[A-Z]{2}$/.test(countryCode)) {
            countryCode = 'US';
        }
        const subtotal = Math.min(999999, Math.max(0, parseFloat(url.searchParams.get('subtotal') || '0') || 0));
        const weight = Math.min(9999, Math.max(0, parseFloat(url.searchParams.get('weight') || '0.1') || 0.1));
        const service = (url.searchParams.get('service') || '').trim().slice(0, 120);

        const quote = await quoteShipping(env, countryCode, weight, { cardKey: service });
        const { cents, rule: rateRule, options, recommendedId, selectedId, exchangeRate, exchangeRateSource, exchangeRateTime, exchangeRateStale, markupUsd } = quote;

        return jsonResponse({
            success: true,
            countryCode,
            weight,
            subtotal,
            shippingFee: quote.manualQuote ? null : cents / 100,
            manualQuote: Boolean(quote.manualQuote),
            manualQuoteReason: quote.reason || null,
            isFreeShipping: false,
            freeShippingThreshold: null,
            amountNeededForFreeShipping: null,
            options: (options || []).map(option => ({
                id: option.id,
                cardKey: option.cardKey,
                carrierName: option.carrierName,
                serviceName: option.serviceName,
                channelName: option.channelName,
                zoneCode: option.zoneCode || null,
                shippingFee: option.shippingFee,
                currency: option.currency || 'USD',
                estimatedDays: option.estimatedDays,
                includesDuties: Boolean(option.includesDuties),
                notes: option.notes || null,
                available: option.available !== false,
                unavailableReason: option.unavailableReason || null,
                // Never expose the forwarder's internal source name (专线BAXI,
                // QIAOCHI…) to the browser; the card key already identifies the rate.
                sourceRef: null,
                effectiveDate: option.effectiveDate || null,
                priority: option.priority || 0,
                maxWeightKg: option.maxWeightKg == null ? null : option.maxWeightKg,
                carrierCode: option.carrierCode || null,
                packageCount: option.packageCount || 1,
                packageMaxWeightKg: option.packageMaxWeightKg == null ? null : option.packageMaxWeightKg,
                packageWeightKg: option.packageWeightKg == null ? null : option.packageWeightKg,
            })),
            recommendedServiceId: recommendedId || null,
            selectedServiceId: selectedId || null,
            // Echo whether the buyer's requested cardKey actually won selection;
            // false means the request was ignored (e.g. unavailable for weight).
            requestedServiceAccepted: service ? selectedId === service : true,
            markupUsd: Number.isFinite(markupUsd) ? markupUsd : 5,
            exchangeRate,
            exchangeRateSource,
            exchangeRateTime: exchangeRateTime || null,
            exchangeRateStale: Boolean(exchangeRateStale),
            rule: rateRule ? {
                countryName: rateRule.country_name,
                channelName: rateRule.channel_name,
                carrierName: rateRule.carrier_name || null,
                zoneCode: rateRule.zone_code || null,
                baseWeight: rateRule.base_weight,
                basePrice: rateRule.base_price,
                extraWeightUnit: rateRule.extra_weight_unit,
                extraPrice: rateRule.extra_price,
                estimatedDays: rateRule.estimated_days,
                includesDuties: Boolean(rateRule.includes_duties),
                notes: rateRule.notes || null,
                sourceRef: null,
                effectiveDate: rateRule.effective_date || null,
                cardKey: rateRule.card_key || null,
                carrierCode: rateRule.carrier_code || null,
                packageCount: rateRule.package_count || 1,
                packageMaxWeight: rateRule.package_max_weight == null ? null : rateRule.package_max_weight,
                rateSource: rateRule.rate_source || 'shipping_rate_cards'
            } : null
        });

    } catch (err) {
        console.error('[SHIPPING] Rate calculation error:', err.message);
        return errorResponse('Failed to calculate shipping rate.', 500);
    }
}