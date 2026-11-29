import { getExchangeRate } from './fx.js';
import { getNumber } from './site-config.js';

export const SHIPPING_MARKUP_USD = 5;

function roundMoney(value) {
    return Math.round(Number(value) * 10) / 10;
}

function roundCents(value) {
    return Math.round(Number(value) * 100);
}

function quoteFromCard(card, weight, exchangeRate) {
    const baseWeight = Number(card.base_weight);
    const unit = Number(card.extra_weight_unit);
    const maxWeight = card.max_weight_kg == null ? null : Number(card.max_weight_kg);
    if (!Number.isFinite(baseWeight) || !Number.isFinite(unit) || !(unit > 0)) return null;
    if (maxWeight != null && weight > maxWeight + 0.0001) return null;

    const extraWeight = Math.max(0, weight - baseWeight);
    const units = extraWeight > 0 ? Math.ceil(Math.round(extraWeight * 1000) / Math.round(unit * 1000)) : 0;
    const totalRmb = Number(card.base_price_rmb) + units * Number(card.extra_price_rmb);
    if (!Number.isFinite(totalRmb) || totalRmb < 0) return null;

    const amount = roundMoney(totalRmb / exchangeRate + SHIPPING_MARKUP_USD);
    const cents = roundCents(amount);
    if (!Number.isFinite(cents) || cents < 0) return null;

    const cardKey = String(card.card_key || `${card.carrier}:${card.country_code}:${card.rate_version || ''}`);
    return {
        id: cardKey,
        cardKey,
        cents,
        shippingFee: amount,
        card,
        basePrice: Number(card.base_price_rmb) / exchangeRate,
        extraPrice: Number(card.extra_price_rmb) / exchangeRate,
        units,
        rule: {
            country_code: card.country_code,
            country_name: card.country_name,
            channel_name: card.service_name,
            carrier_name: card.carrier,
            service_name: card.service_name,
            zone_code: card.zone_code,
            base_weight: baseWeight,
            base_price: Number(card.base_price_rmb) / exchangeRate,
            extra_weight_unit: unit,
            extra_price: Number(card.extra_price_rmb) / exchangeRate,
            estimated_days: card.estimated_days,
            includes_duties: Boolean(card.includes_duties),
            notes: card.notes,
            source_ref: card.source_ref,
            effective_date: card.rate_version,
            card_key: cardKey,
            shipping_fee: amount,
            exchange_rate: exchangeRate,
            rate_source: 'shipping_rate_cards',
        },
    };
}

function sortOptions(options) {
    // Highest total first: the priciest service is the recommended option.
    return options.sort((a, b) => {
        if (a.cents !== b.cents) return b.cents - a.cents;
        const priority = Number(b.card.priority || 0) - Number(a.card.priority || 0);
        if (priority !== 0) return priority;
        return Number(a.card.max_weight_kg ?? 9999) - Number(b.card.max_weight_kg ?? 9999);
    });
}

function publicOption(option) {
    return {
        id: option.id,
        cardKey: option.cardKey,
        carrierName: option.card.carrier,
        serviceName: option.card.service_name,
        channelName: option.card.service_name,
        zoneCode: option.card.zone_code || null,
        shippingFee: option.shippingFee,
        currency: 'USD',
        estimatedDays: option.card.estimated_days || null,
        includesDuties: Boolean(option.card.includes_duties),
        notes: option.card.notes || null,
        sourceRef: option.card.source_ref || null,
        effectiveDate: option.card.rate_version || null,
        priority: Number(option.card.priority || 0),
        maxWeightKg: option.card.max_weight_kg == null ? null : Number(option.card.max_weight_kg),
    };
}

function legacyOption(rateRule, countryCode, cents, amount, exchangeRate) {
    const cardKey = `legacy:${countryCode}`;
    return {
        id: cardKey,
        cardKey,
        cents,
        shippingFee: amount,
        rule: {
            ...rateRule,
            card_key: cardKey,
            shipping_fee: amount,
            exchange_rate: exchangeRate,
            rate_source: 'shipping_rates',
        },
        card: {
            carrier: rateRule.carrier_name || 'Standard',
            service_name: rateRule.channel_name || 'Standard shipping',
            zone_code: null,
            estimated_days: rateRule.estimated_days || null,
            includes_duties: false,
            notes: null,
            source_ref: null,
            rate_version: null,
            priority: 0,
            max_weight_kg: null,
        },
    };
}

export async function quoteShipping(env, countryCode, weight, options = {}) {
    const fx = await getExchangeRate(env);
    const exchangeRate = fx.rate;
    const requestedCardKey = String(options.cardKey || '').trim();

    // 1. Carrier rate cards: every eligible service for this destination/weight.
    try {
        const cards = await env.DB.prepare(
            `SELECT card_key, country_code, country_name, carrier, service_name, zone_code,
                    base_weight, base_price_rmb, extra_weight_unit, extra_price_rmb,
                    max_weight_kg, estimated_days, includes_duties, notes, source_ref,
                    rate_version, priority
             FROM shipping_rate_cards
             WHERE country_code = ? AND is_active = 1`
        ).bind(countryCode).all();

        const quoted = sortOptions((cards.results || [])
            .map(card => quoteFromCard(card, weight, exchangeRate))
            .filter(Boolean));

        if (quoted.length) {
            const selected = quoted.find(option => option.cardKey === requestedCardKey) || quoted[0];
            return {
                cents: selected.cents,
                rule: selected.rule,
                options: quoted.map(publicOption),
                recommendedId: quoted[0].id,
                selectedId: selected.id,
                requestedServiceAccepted: !requestedCardKey || selected.cardKey === requestedCardKey,
                exchangeRate,
                exchangeRateSource: fx.source,
                exchangeRateTime: fx.providerTime,
                exchangeRateStale: fx.stale,
                markupUsd: SHIPPING_MARKUP_USD,
            };
        }
    } catch (err) {
        // A missing migration must not take the whole quote/checkout flow down.
        console.warn('[SHIPPING] Rate cards unavailable:', err.message);
    }

    // 2. Legacy single-rate table.
    let rateRule = await env.DB.prepare(
        `SELECT country_code, country_name, channel_name, base_weight, base_price,
                extra_weight_unit, extra_price, free_shipping_threshold, estimated_days
         FROM shipping_rates 
         WHERE country_code = ? AND is_active = 1 
         LIMIT 1`
    ).bind(countryCode).first();

    // 3. Fallback to 'DEFAULT' global rule if country specific rule is absent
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
        const baseCents = Number.isFinite(configured) ? configured : countryCode === 'US' ? 4800 : 7000;
        const amount = roundMoney(baseCents / 100 + SHIPPING_MARKUP_USD);
        const cents = roundCents(amount);
        const cardKey = `fallback:${countryCode}`;
        const rule = {
            country_code: countryCode,
            country_name: countryCode,
            channel_name: 'International shipping',
            carrier_name: null,
            card_key: cardKey,
            shipping_fee: amount,
            exchange_rate: exchangeRate,
            rate_source: 'fallback',
        };
        return {
            cents,
            rule,
            options: [{
                id: cardKey,
                cardKey,
                carrierName: 'Standard',
                serviceName: 'International shipping',
                channelName: 'International shipping',
                zoneCode: null,
                shippingFee: amount,
                currency: 'USD',
                estimatedDays: null,
                includesDuties: false,
                notes: null,
                sourceRef: null,
                effectiveDate: null,
                priority: 0,
                maxWeightKg: null,
            }],
            recommendedId: cardKey,
            selectedId: cardKey,
            requestedServiceAccepted: true,
            exchangeRate,
            exchangeRateSource: fx.source,
            exchangeRateTime: fx.providerTime,
            exchangeRateStale: fx.stale,
            markupUsd: SHIPPING_MARKUP_USD,
        };
    }

    const base = Number(rateRule.base_weight);
    const unit = Number(rateRule.extra_weight_unit);
    if (weight > base && !(unit > 0)) throw new Error('Invalid shipping rate unit.');
    const extra = Math.round((weight - base) * 1000);
    const units = extra > 0 ? Math.ceil(extra / Math.round(unit * 1000)) : 0;
    const legacyUsd = Number(rateRule.base_price) + units * Number(rateRule.extra_price);
    const amount = roundMoney(legacyUsd + SHIPPING_MARKUP_USD);
    const cents = roundCents(amount);
    if (!Number.isFinite(cents) || cents < 0) throw new Error('Invalid shipping rate.');
    const option = legacyOption(rateRule, countryCode, cents, amount, exchangeRate);
    return {
        cents: option.cents,
        rule: option.rule,
        options: [publicOption(option)],
        recommendedId: option.id,
        selectedId: option.id,
        requestedServiceAccepted: true,
        exchangeRate,
        exchangeRateSource: fx.source,
        exchangeRateTime: fx.providerTime,
        exchangeRateStale: fx.stale,
        markupUsd: SHIPPING_MARKUP_USD,
    };
}
