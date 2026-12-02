import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { quoteShipping } from '../functions/_utils/shipping.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SQL = path.join(ROOT, 'sql', 'logistics_rate_cards_2026-12-01.sql');
const FX = 6.75; // built-in fallback of getExchangeRate(), used when no provider answers
const roundMoney = value => Math.round(Number(value) * 10) / 10; // mirrors shipping.js
const MARKUP = 5;

const NUMBER = /^-?\d+(?:\.\d+)?$/;
const QUOTED = /^'(?:[^']|'')*'/;

/** Split one VALUES tuple on top-level commas. */
function fields(tuple) {
    const out = [];
    let i = 0;
    const push = raw => {
        const text = raw.trim();
        if (text === 'NULL') out.push(null);
        else if (NUMBER.test(text)) out.push(Number(text));
        else if (text.startsWith("'")) out.push(text.slice(1, -1).replace(/''/g, "'"));
        else out.push(text);
    };
    while (i < tuple.length) {
        if (tuple[i] === "'") {
            let j = i + 1;
            while (j < tuple.length) {
                if (tuple[j] === "'" && tuple[j + 1] === "'") { j += 2; continue; }
                if (tuple[j] === "'") break;
                j++;
            }
            out.push(tuple.slice(i, j + 1).replace(/''/g, "'").slice(1, -1));
            i = j + 1;
            while (tuple[i] === ',' || tuple[i] === ' ') i++;
            continue;
        }
        let j = tuple.indexOf(',', i);
        if (j === -1) j = tuple.length;
        push(tuple.slice(i, j));
        i = j + 1;
    }
    return out;
}

/** Parse the generated INSERT statements so tests compare against the shipped cards. */
function loadCards() {
    const text = fs.readFileSync(SQL, 'utf8');
    const cards = [];
    const insertRe = /INSERT INTO shipping_rate_cards \(([^)]+)\) VALUES([\s\S]*?);\n/g;
    let m;
    while ((m = insertRe.exec(text))) {
        const columns = m[1].split(',').map(c => c.trim());
        const tuples = m[2].match(/\([\s\S]*?\)(?=,|\n*$)/g) || [];
        for (const raw of tuples) {
            const values = fields(raw.slice(1, raw.lastIndexOf(')')));
            if (values.length !== columns.length) continue;
            cards.push(Object.fromEntries(columns.map((c, i) => [c, values[i]])));
        }
    }
    return cards;
}

const CARDS = loadCards();

function envWith(cards) {
    return {
        DB: {
            prepare() {
                return {
                    bind(code) {
                        return { async all() { return { results: cards.filter(c => c.country_code === code && c.is_active === 1) }; } };
                    },
                };
            },
        },
    };
}

const money = (rmb, fx = FX) => roundMoney(rmb / fx + MARKUP);

test('generated SQL covers every workbook channel exactly once', () => {
    assert.equal(CARDS.length, 494);
    assert.equal(new Set(CARDS.map(c => c.card_key)).size, 494);
    assert.deepEqual([...new Set(CARDS.map(c => c.carrier))].sort(), ['FedEx', 'UPS', '专线BX', '专线QC']);
    for (const card of CARDS) {
        assert.match(card.card_key, /^(FDX|UPS|QC|BX):[A-Z]{2}:2026-12-01$/);
        assert.equal(card.rate_version, 'Qiaochi 2026.12.01');
        assert.equal(card.base_weight, 0.5);
        assert.equal(card.extra_weight_unit, 0.5);
        assert.equal(card.includes_duties, 0, 'duties are never promised on the storefront');
        assert.doesNotMatch(String(card.service_name) + String(card.carrier), /Shanghai|上海|乔池/i);
    }
    assert.deepEqual(CARDS.filter(c => c.is_active === 0).map(c => c.card_key).sort(),
        ['QC:IL:2026-12-01', 'QC:MX:2026-12-01']);
});

test('US recommends FedEx and prices every carrier from the workbook', async () => {
    const quote = await quoteShipping(envWith(CARDS), 'US', 0.5);
    assert.equal(quote.recommendedId, 'FDX:US:2026-12-01');
    const byId = Object.fromEntries(quote.options.map(o => [o.id, o]));
    assert.equal(byId['FDX:US:2026-12-01'].shippingFee, money(550, quote.exchangeRate));
    assert.equal(byId['UPS:US:2026-12-01'].shippingFee, money(550, quote.exchangeRate));
    assert.equal(byId['QC:US:2026-12-01'].shippingFee, money(360, quote.exchangeRate));
    assert.equal(byId['BX:US:2026-12-01'].shippingFee, money(289, quote.exchangeRate), 'tiered first weight collapsed to the heaviest tier');
    assert.equal(byId['BX:US:2026-12-01'].carrierName, 'BX Line');
    assert.ok(quote.options.every(o => !/Shanghai|乔池|Qiaochi/i.test(o.carrierName + ' ' + o.serviceName)));
});

test('a 2.5 kg order to Brazil ships as two BX parcels instead of one oversized one', async () => {
    const quote = await quoteShipping(envWith(CARDS), 'BR', 2.5);
    // 1600 RMB of BX parcels loses to one FedEx parcel of 580 + 4 x 140, so FedEx still leads
    // for this weight; what matters is that BX is quoted as parcels instead of refused.
    assert.equal(quote.recommendedId, 'FDX:BR:2026-12-01');
    const bx = quote.options.find(o => o.id === 'BX:BR:2026-12-01');
    assert.equal(bx.packageCount, 2);
    assert.equal(bx.packageMaxWeightKg, 2);
    // 2.5 kg over a 2 kg card = 2 parcels of 1.25 kg, 480 + 2 x 160 = 800 RMB each = 1600 RMB.
    assert.equal(bx.shippingFee, money(1600, quote.exchangeRate));
});

test('Mexico prefers BX while it fits, then falls back to FedEx', async () => {
    const small = await quoteShipping(envWith(CARDS), 'MX', 1);
    assert.equal(small.recommendedId, 'BX:MX:2026-12-01');
    assert.ok(!small.options.some(o => o.carrierCode === 'QC'), 'suspended QC line must not be quoted');
    const over = await quoteShipping(envWith(CARDS), 'MX', 3);
    assert.deepEqual(over.options.map(o => o.id).sort(), ['BX:MX:2026-12-01', 'FDX:MX:2026-12-01', 'UPS:MX:2026-12-01']);
    assert.equal(over.selectedId, 'FDX:MX:2026-12-01');
});

test('a country with no card becomes a manual quote, never a guessed number', async () => {
    const quote = await quoteShipping(envWith(CARDS), 'XA', 1);
    assert.equal(quote.manualQuote, true);
    assert.equal(quote.shippingFee, null);
    assert.deepEqual(quote.options, []);
});

test('cards carry their own weight ceiling (SA QC stops at 3 kg, IL QC is suspended)', async () => {
    const sa = await quoteShipping(envWith(CARDS), 'SA', 4);
    const qc = sa.options.find(o => o.carrierCode === 'QC');
    assert.equal(qc.packageCount, 2);
    assert.equal(qc.packageMaxWeightKg, 3);
    const il = await quoteShipping(envWith(CARDS), 'IL', 1);
    assert.ok(!il.options.some(o => o.carrierCode === 'QC'));
    assert.equal(il.recommendedId, 'FDX:IL:2026-12-01');
});
