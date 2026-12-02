import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteShipping } from '../functions/_utils/shipping.js';

// Minimal D1 stand-in: one prepared statement, bound parameters, all() returns the rows.
function envWith(cards) {
    return {
        DB: {
            prepare(sql) {
                // The FX cache write is best-effort; only the rate-card read matters here.
                if (!/FROM shipping_rate_cards/.test(sql)) {
                    return { bind: () => ({ async run() { return { success: true }; }, async all() { return { results: [] }; } }) };
                }
                return {
                    bind(code) {
                        return {
                            async all() {
                                return { results: cards.filter(c => c.country_code === code) };
                            },
                        };
                    },
                };
            },
        },
        // getExchangeRate falls back to the fixed rate when every provider is unreachable.
        YAHOO_FX: undefined,
    };
}

function card(over = {}) {
    return {
        card_key: 'QC:US:2026-12-01',
        country_code: 'US',
        country_name: '美国',
        carrier: '专线QC',
        service_name: 'Dedicated line',
        zone_code: '0.5-20KG',
        base_weight: 0.5,
        base_price_rmb: 360,
        extra_weight_unit: 0.5,
        extra_price_rmb: 100,
        max_weight_kg: 20,
        estimated_days: '10-15 days',
        includes_duties: 0,
        notes: null,
        source_ref: null,
        rate_version: 'Qiaochi 2026.12.01',
        priority: 0,
        is_active: 1,
        ...over,
    };
}

test('dedicated line splits a 2.5 kg order into parcels priced per parcel', async () => {
    const bx = card({ card_key: 'BX:BR:2026-12-01', country_code: 'BR', carrier: '专线BX', base_price_rmb: 480, extra_price_rmb: 160, max_weight_kg: 2 });
    const quote = await quoteShipping(envWith([bx]), 'BR', 2.5);
    assert.equal(quote.manualQuote, false);
    const option = quote.options[0];
    assert.equal(option.packageCount, 2);
    assert.equal(option.packageMaxWeightKg, 2);
    assert.equal(option.packageWeightKg, 1.25);
    // 1.25 kg -> first weight + 2 extra units = 480 + 320 = 800 per parcel, two parcels.
    // 1600 RMB / 7.1 + 5 USD markup, rounded to one decimal.
    assert.equal(option.shippingFee, Math.round((1600 / quote.exchangeRate + 5) * 10) / 10);
    assert.equal(quote.rule.package_count, 2);
});

test('a single parcel inside the limit is priced once', async () => {
    const quote = await quoteShipping(envWith([card()]), 'US', 1.0);
    const option = quote.options[0];
    assert.equal(option.packageCount, 1);
    // 1.0 kg -> 360 + 1 unit x 100 = 460 RMB.
    assert.equal(option.shippingFee, Math.round((460 / quote.exchangeRate + 5) * 10) / 10);
});

test('the buyer-chosen carrier wins over price', async () => {
    const fedex = card({ card_key: 'FDX:US:2026-12-01', carrier: 'FedEx', service_name: 'Express', base_price_rmb: 550, extra_price_rmb: 120, max_weight_kg: null, priority: 100 });
    const bx = card({ card_key: 'BX:US:2026-12-01', carrier: '专线BX', base_price_rmb: 289, extra_price_rmb: 88, max_weight_kg: 2 });
    const quote = await quoteShipping(envWith([fedex, bx]), 'US', 0.5);
    assert.equal(quote.recommendedId, 'FDX:US:2026-12-01');
    assert.equal(quote.selectedId, 'FDX:US:2026-12-01');
    assert.deepEqual(quote.options.map(o => o.id).sort(), ['BX:US:2026-12-01', 'FDX:US:2026-12-01']);
});

test('without a preferred carrier the cheapest option is recommended', async () => {
    const fedex = card({ card_key: 'FDX:DE:2026-12-01', country_code: 'DE', carrier: 'FedEx', service_name: 'Express', base_price_rmb: 520, extra_price_rmb: 100, max_weight_kg: null });
    const bx = card({ card_key: 'BX:DE:2026-12-01', country_code: 'DE', carrier: '专线BX', base_price_rmb: 268, extra_price_rmb: 80, max_weight_kg: 2 });
    const quote = await quoteShipping(envWith([fedex, bx]), 'DE', 0.5);
    assert.equal(quote.recommendedId, 'BX:DE:2026-12-01');
});

test('a destination with no rate card goes to a manual quote instead of a made-up price', async () => {
    const quote = await quoteShipping(envWith([]), 'ZZ', 1);
    assert.equal(quote.manualQuote, true);
    assert.equal(quote.reason, 'no_rate_for_destination');
    assert.equal(quote.shippingFee, null);
    assert.deepEqual(quote.options, []);
    assert.equal(quote.rule.rate_source, 'manual_quote');
});

test('buyer-facing names never leak the forwarder', async () => {
    const quote = await quoteShipping(envWith([card({ max_weight_kg: 20 })]), 'US', 0.5);
    const option = quote.options[0];
    assert.equal(option.carrierName, 'QC Line');
    assert.equal(option.carrierCode, 'QC');
    assert.equal(option.serviceName, 'Dedicated line');
    const visible = [option.carrierName, option.carrierCode, option.serviceName, option.channelName, option.notes].join(' ');
    assert.doesNotMatch(visible, /QIAOCHI|Qiaochi|Shanghai|Shanghai|上海|乔池|BAXI|Baxi/i);
    // The workbook version string stays internal (effectiveDate), it is not a display name.
    assert.equal(option.effectiveDate, 'Qiaochi 2026.12.01');
});