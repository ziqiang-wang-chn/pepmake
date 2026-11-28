import { getNumber } from './site-config.js';

export async function quoteShipping(env, countryCode, weight) {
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
        const configKey = countryCode === 'US' ? 'US_FALLBACK_SHIPPING_CENTS' : 'INTL_FALLBACK_SHIPPING_CENTS';
        const configured = await getNumber(env, configKey);
        const cents = Number.isFinite(configured) ? configured : countryCode === 'US' ? 4800 : 7000;
        return { cents, rule: null };
    }

    const base = Number(rateRule.base_weight);
    const unit = Number(rateRule.extra_weight_unit);
    if (weight > base && !(unit > 0)) throw new Error('Invalid shipping rate unit.');
    const extra = Math.round((weight - base) * 1000);
    const units = extra > 0 ? Math.ceil(extra / Math.round(unit * 1000)) : 0;
    const cents = Math.round((Number(rateRule.base_price) + units * Number(rateRule.extra_price)) * 100);
    if (!Number.isFinite(cents) || cents < 0) throw new Error('Invalid shipping rate.');
    return { cents, rule: rateRule };
}
