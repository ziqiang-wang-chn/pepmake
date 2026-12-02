import { getExchangeRate } from './fx.js';

export const SHIPPING_MARKUP_USD = 5;

/** Forwarder codes stored in shipping_rate_cards.carrier, mapped to what a buyer may see. */
const CARRIER_DISPLAY = {
    '专线QC': { code: 'QC', name: 'QC Line' },
    '专线BX': { code: 'BX', name: 'BX Line' },
    FedEx: { code: 'FDX', name: 'FedEx' },
    UPS: { code: 'UPS', name: 'UPS' },
};

function roundMoney(value) {
    return Math.round(Number(value) * 10) / 10;
}

function roundCents(value) {
    return Math.round(Number(value) * 100);
}

function carrierDisplay(card) {
    const raw = String(card.carrier || '').trim();
    const mapped = CARRIER_DISPLAY[raw];
    if (mapped) return mapped;
    const prefix = String(card.card_key || '').split(':')[0].toUpperCase();
    const byPrefix = { FDX: CARRIER_DISPLAY['FedEx'], UPS: CARRIER_DISPLAY['UPS'], QC: CARRIER_DISPLAY['专线QC'], BX: CARRIER_DISPLAY['专线BX'] };
    if (byPrefix[prefix]) return byPrefix[prefix];
    return { code: raw || 'STD', name: raw || 'International shipping' };
}

function maxWeightOf(card) {
    return card.max_weight_kg == null || card.max_weight_kg === '' ? null : Number(card.max_weight_kg);
}

/**
 * Price one parcel against a rate card: first weight, then every extra unit.
 * Returns null when the parcel cannot be carried by this card (weight outside 0 < w <= max).
 */
function priceParcel(card, weight, exchangeRate, { allowOverLimit = false } = {}) {
    const baseWeight = Number(card.base_weight);
    const unit = Number(card.extra_weight_unit);
    const maxWeight = maxWeightOf(card);
    if (!Number.isFinite(baseWeight) || !Number.isFinite(unit) || !(unit > 0)) return null;
    if (!(weight > 0)) return null;
    if (maxWeight != null && weight > maxWeight + 0.0001 && !allowOverLimit) return null;

    const extraWeight = Math.max(0, weight - baseWeight);
    const units = extraWeight > 0 ? Math.ceil(Math.round(extraWeight * 1000) / Math.round(unit * 1000)) : 0;
    const totalRmb = Number(card.base_price_rmb) + units * Number(card.extra_price_rmb);
    if (!Number.isFinite(totalRmb) || totalRmb < 0) return null;

    const amount = roundMoney(totalRmb / exchangeRate + SHIPPING_MARKUP_USD);
    const cents = roundCents(amount);
    if (!Number.isFinite(cents) || cents < 0) return null;
    return { totalRmb, amount, cents, units, extraWeight };
}

/**
 * Split the total weight into the fewest parcels a card allows and price each one.
 * Over-limit weight is divided evenly, so 3 kg against a 2 kg card ships as 2 x 1.5 kg
 * rather than 2 kg + 1 kg (same money here, but it never leaves a 0 kg parcel behind).
 */
function quoteParcelPlan(card, weight, exchangeRate) {
    const maxWeight = maxWeightOf(card);
    const parcels = maxWeight != null && maxWeight > 0 && weight > maxWeight + 0.0001
        ? Math.ceil(Math.round(weight * 1000) / Math.round(maxWeight * 1000))
        : 1;
    const perParcel = Number((weight / parcels).toFixed(3));
    const single = priceParcel(card, perParcel, exchangeRate, { allowOverLimit: maxWeight == null && parcels > 1 });
    if (!single) return null;
    const rmb = single.totalRmb * parcels;
    const amount = roundMoney(rmb / exchangeRate + SHIPPING_MARKUP_USD);
    const cents = roundCents(amount);
    if (!Number.isFinite(cents) || cents < 0) return null;
    return {
        ...single,
        amount,
        cents,
        rmb,
        units: single.units * parcels,
        parcels,
        perParcelWeight: perParcel,
        parcelMax: maxWeight,
    };
}

function quoteFromCard(card, weight, exchangeRate) {
    const plan = quoteParcelPlan(card, weight, exchangeRate);
    if (!plan) return null;

    const display = carrierDisplay(card);
    const cardKey = String(card.card_key || `${display.code}:${card.country_code}:${card.rate_version || ''}`);
    const notes = card.notes ? String(card.notes) : null;
    return {
        id: cardKey,
        cardKey,
        cents: plan.cents,
        shippingFee: plan.amount,
        card,
        basePrice: Number(card.base_price_rmb) / exchangeRate,
        extraPrice: Number(card.extra_price_rmb) / exchangeRate,
        units: plan.units,
        parcels: plan.parcels,
        parcelMax: plan.parcelMax,
        parcelWeight: plan.perParcelWeight,
        rule: {
            country_code: card.country_code,
            country_name: card.country_name,
            channel_name: card.service_name,
            carrier_name: display.name,
            carrier_code: display.code,
            service_name: card.service_name,
            zone_code: card.zone_code,
            base_weight: Number(card.base_weight),
            base_price: Number(card.base_price_rmb) / exchangeRate,
            extra_weight_unit: Number(card.extra_weight_unit),
            extra_price: Number(card.extra_price_rmb) / exchangeRate,
            estimated_days: card.estimated_days,
            includes_duties: false,
            notes,
            source_ref: card.source_ref,
            effective_date: card.rate_version,
            card_key: cardKey,
            shipping_fee: plan.amount,
            exchange_rate: exchangeRate,
            rate_source: 'shipping_rate_cards',
            package_count: plan.parcels,
            package_max_weight: plan.parcelMax,
        },
    };
}

/** Buyer-chosen carrier first, then cheapest, then the card that needs the fewest parcels. */
function sortOptions(options) {
    return options.sort((a, b) => {
        const priority = Number(b.card.priority || 0) - Number(a.card.priority || 0);
        if (priority !== 0) return priority;
        if (a.cents !== b.cents) return a.cents - b.cents;
        if (a.parcels !== b.parcels) return a.parcels - b.parcels;
        return String(a.id).localeCompare(String(b.id));
    });
}

function publicOption(option) {
    return {
        id: option.id,
        cardKey: option.cardKey,
        carrierName: option.card.carrier_name || carrierDisplay(option.card).name,
        carrierCode: carrierDisplay(option.card).code,
        serviceName: option.card.service_name,
        channelName: option.card.service_name,
        zoneCode: option.card.zone_code || null,
        shippingFee: option.shippingFee,
        currency: 'USD',
        estimatedDays: option.card.estimated_days || null,
        includesDuties: false,
        notes: option.card.notes || null,
        sourceRef: option.card.source_ref || null,
        effectiveDate: option.card.rate_version || null,
        priority: Number(option.card.priority || 0),
        maxWeightKg: maxWeightOf(option.card),
        packageCount: option.parcels || 1,
        packageMaxWeightKg: option.parcelMax == null ? null : option.parcelMax,
        packageWeightKg: option.parcelWeight == null ? null : option.parcelWeight,
    };
}

const MANUAL_QUOTE_RULE = {
    country_code: null,
    country_name: null,
    channel_name: 'Manual shipping quote',
    carrier_name: null,
    carrier_code: null,
    service_name: 'Manual shipping quote',
    zone_code: null,
    estimated_days: null,
    includes_duties: false,
    notes: null,
    source_ref: null,
    effective_date: null,
    card_key: null,
    shipping_fee: null,
    rate_source: 'manual_quote',
    package_count: 1,
};

/**
 * Price shipping for one destination.
 *
 * Rates come from shipping_rate_cards only. A destination with no usable card is not
 * priced here at all: the order goes to a manual quote instead of an invented number.
 */
export async function quoteShipping(env, countryCode, weight, options = {}) {
    const fx = await getExchangeRate(env);
    const exchangeRate = fx.rate;
    const requestedCardKey = String(options.cardKey || '').trim();
    const base = {
        exchangeRate,
        exchangeRateSource: fx.source,
        exchangeRateTime: fx.providerTime,
        exchangeRateStale: fx.stale,
        markupUsd: SHIPPING_MARKUP_USD,
    };
    const manual = (reason) => ({
        cents: 0,
        shippingFee: null,
        rule: MANUAL_QUOTE_RULE,
        options: [],
        recommendedId: null,
        selectedId: null,
        requestedServiceAccepted: false,
        manualQuote: true,
        reason,
        ...base,
    });

    let cards = [];
    try {
        const result = await env.DB.prepare(
            `SELECT card_key, country_code, country_name, carrier, service_name, zone_code,
                    base_weight, base_price_rmb, extra_weight_unit, extra_price_rmb,
                    max_weight_kg, estimated_days, includes_duties, notes, source_ref,
                    rate_version, priority, is_active
             FROM shipping_rate_cards
             WHERE country_code = ?`
        ).bind(countryCode).all();
        cards = result.results || [];
    } catch (err) {
        console.warn('[SHIPPING] Rate cards unavailable:', err.message);
        return manual('rate_table_unavailable');
    }

    if (!cards.length) return manual('no_rate_for_destination');

    // A line that is switched off is still shown, marked unavailable, so a buyer can see it exists
    // instead of wondering why the forwarder they were told about is missing.
    const unavailable = cards
        .filter(card => !Number(card.is_active))
        .map(card => ({
            ...publicOption({ id: card.card_key, cardKey: card.card_key, card, cents: null, shippingFee: null, parcels: 1, parcelMax: maxWeightOf(card), parcelWeight: null }),
            available: false,
            unavailableReason: 'temporarily_suspended',
        }));

    const active = cards.filter(card => Number(card.is_active));
    const quoted = sortOptions(active.map(card => quoteFromCard(card, weight, exchangeRate)).filter(Boolean));
    if (!quoted.length) return manual('no_rate_for_weight');

    const selected = quoted.find(option => option.cardKey === requestedCardKey) || quoted[0];
    return {
        cents: selected.cents,
        shippingFee: selected.shippingFee,
        rule: selected.rule,
        options: [...quoted.map(publicOption), ...unavailable],
        recommendedId: quoted[0].id,
        selectedId: selected.id,
        requestedServiceAccepted: !requestedCardKey || selected.cardKey === requestedCardKey,
        manualQuote: false,
        ...base,
    };
}
