#!/usr/bin/env node
/**
 * Build the 2026-12-01 shipping rate cards migration from the carrier workbook export.
 *
 *   node scripts/build_logistics_rate_cards_2026-12-01.mjs
 *
 * Input : C:/Users/Qidai/Downloads/物流首重续重-按国家强弱排序-2026-12-01.json
 * Output: sql/logistics_rate_cards_2026-12-01.sql  (idempotent: clears the table, re-seeds it)
 *
 * Conventions requested by operations:
 *  - carrier / service_name are English only; no city names (Shanghai etc.) anywhere.
 *  - Dedicated lines are stored as "专线QC" / "专线BX" so an order row shows which forwarder ran.
 *  - Card keys are "<CODE>:<CC>:<version>".
 *  - One card per carrier/country: tiered first-weight tables collapse to their
 *    heaviest tier (US BAXI: 279/88 -> 289/88) instead of several overlapping cards.
 *  - Weight ceilings from the note text win over the workbook weightRange.
 *  - A channel marked "暂停" still lands in the table but stays inactive.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.env.RATE_SOURCE || 'C:/Users/Qidai/Downloads/物流首重续重-按国家强弱排序-2026-12-01.json';
const OUT = path.join(ROOT, 'sql', 'logistics_rate_cards_2026-12-01.sql');
const VERSION = 'Qiaochi 2026.12.01';

// Buyer-specified priority: their pick first, everything else by price.
const PREFERRED = { US: 'FDX', BR: 'BX', MX: 'BX' };

const CHANNELS = [
    { src: 'FedEx', code: 'FDX', carrier: 'FedEx', service: 'Express', duties: true, sheet: 'QIAOCHI.xlsx', defaultMax: null },
    { src: 'UPS', code: 'UPS', carrier: 'UPS', service: 'Expedited', duties: false, sheet: 'QIAOCHI.xlsx', defaultMax: null },
    { src: '专线QIAOCHI', code: 'QC', carrier: '专线QC', service: 'Dedicated line', duties: false, sheet: 'QIAOCHI.xlsx', defaultMax: 20 },
    { src: '专线BAXI', code: 'BX', carrier: '专线BX', service: 'Dedicated line', duties: true, sheet: 'BAXIMOXIGE.xlsx', defaultMax: null },
];

const GROUP_NOTES = new Set(['欧盟一组', '欧盟二组', '限重2kg', '限重3kg', '限重5kg', '限重10kg', '专线暂停']);

function maxFromNote(note) {
    const hit = String(note || '').match(/限重\s*(\d+(?:\.\d+)?)\s*kg/i);
    return hit ? Number(hit[1]) : null;
}

function maxFromRange(range) {
    const hit = String(range || '').match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*kg/i);
    return hit ? Number(hit[2]) : null;
}

function isPaused(channel) {
    return /暂停/.test(String(channel.note || '') + ' ' + String(channel.zoneLabel || ''));
}

function englishDays(value) {
    const text = String(value || '').trim();
    if (!text) return null;
    const exact = text.match(/^(\d+)\s*[-–~]\s*(\d+)\s*[天日]$/);
    if (exact) return exact[1] + '-' + exact[2] + ' days';
    const around = text.match(/^(\d+)\s*[-–~]\s*(\d+)\s*[天日]左右$/);
    if (around) return 'about ' + around[1] + '-' + around[2] + ' days';
    const single = text.match(/^(\d+)\s*[天日](?:左右)?$/);
    if (single) return 'about ' + single[1] + ' days';
    return text;
}

function collapseTiers(channel) {
    const tiers = Array.isArray(channel.weightTiers) ? channel.weightTiers : [];
    if (!tiers.length) return { first: Number(channel.firstWeight), extra: Number(channel.additionalWeight), collapsed: false };
    let heaviest = tiers[0];
    let heaviestTop = -1;
    for (const tier of tiers) {
        const top = maxFromRange(tier.weightRange);
        const rank = top == null ? 0 : top;
        if (rank >= heaviestTop) {
            heaviestTop = rank;
            heaviest = tier;
        }
    }
    const first = Number(heaviest.firstWeight);
    const extra = Number(heaviest.additionalWeight);
    const collapsed = first !== Number(channel.firstWeight) || extra !== Number(channel.additionalWeight);
    return { first, extra, collapsed };
}

function sqlString(value) {
    if (value == null || value === '') return 'NULL';
    return "'" + String(value).replace(/'/g, "''") + "'";
}

function sqlNumber(value) {
    if (value == null || value === '' || !Number.isFinite(Number(value))) return 'NULL';
    return String(Number(value));
}

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const rows = [];
const seen = new Set();
const suspended = [];
const stats = { FDX: 0, UPS: 0, QC: 0, BX: 0 };

for (const country of data.countries || []) {
    const cc = String(country.countryCode || '').toUpperCase().trim();
    if (!/^[A-Z]{2}$/.test(cc)) continue;
    for (const def of CHANNELS) {
        const channel = country.channels?.[def.src];
        if (!channel || !(Number(channel.firstWeight) > 0)) continue;

        const cardKey = def.code + ':' + cc + ':2026-12-01';
        if (seen.has(cardKey)) continue;
        seen.add(cardKey);

        const { first, extra, collapsed } = collapseTiers(channel);
        if (!(first > 0) || !(extra >= 0)) continue;

        const noteMax = maxFromNote(channel.note);
        const rangeMax = maxFromRange(channel.weightRange);
        const maxWeight = noteMax != null ? noteMax : rangeMax != null ? rangeMax : def.defaultMax;

        const paused = isPaused(channel);
        if (paused) suspended.push(cc + ' ' + def.src);
        const active = paused ? 0 : 1;

        const priority = PREFERRED[cc] === def.code ? 100 : 0;

        const notes = [];
        if (channel.note && !GROUP_NOTES.has(channel.note)) notes.push(channel.note);
        if (/含关税|包税|双清/.test(String(channel.zoneLabel || '') + ' ' + String(channel.note || ''))) {
            notes.push('Duties included');
        }
        if (collapsed) notes.push('Tiered first weight collapsed to the heaviest tier');
        if (paused) notes.push('Currently unavailable - line suspended by the forwarder');

        const sourceRef = [
            'rank ' + (country.strengthRank ?? ''),
            def.src,
            channel.zone || channel.zoneLabel || channel.weightRange || '',
            channel.lastMileCarrier ? 'last mile ' + channel.lastMileCarrier : '',
        ].filter(Boolean).join(' | ');

        rows.push([
            sqlString(cardKey),
            sqlString(cc),
            sqlString(country.country || cc),
            sqlString(def.carrier),
            sqlString(def.service),
            sqlString(channel.zone || channel.zoneLabel || channel.weightRange || null),
            '0.5',
            sqlNumber(first),
            '0.5',
            sqlNumber(extra),
            sqlNumber(maxWeight),
            sqlString(englishDays(channel.deliveryTime)),
            0, // duties are never promised on the storefront
            sqlString(notes.join('; ') || null),
            sqlString(def.sheet),
            sqlString(sourceRef),
            sqlString(VERSION),
            String(active),
            String(priority),
        ]);
        stats[def.code] += 1;
    }
}

const columns = [
    'card_key', 'country_code', 'country_name', 'carrier', 'service_name', 'zone_code',
    'base_weight', 'base_price_rmb', 'extra_weight_unit', 'extra_price_rmb',
    'max_weight_kg', 'estimated_days', 'includes_duties', 'notes',
    'source_sheet', 'source_ref', 'rate_version', 'is_active', 'priority',
];

const lines = [];
lines.push('-- Shipping rate cards, workbook of 2026-12-01 (RMB first weight / additional 0.5 kg).');
lines.push('-- Generated by scripts/build_logistics_rate_cards_2026-12-01.mjs - do not edit by hand.');
lines.push('-- Sources: QIAOCHI.xlsx (effective 2026-10-08), BAXIMOXIGE.xlsx.');
lines.push('-- Regenerate: node scripts/build_logistics_rate_cards_2026-12-01.mjs');
lines.push('BEGIN;');
lines.push('DELETE FROM shipping_rate_cards;');
const CHUNK = 40;
for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    lines.push('INSERT INTO shipping_rate_cards (' + columns.join(', ') + ') VALUES');
    lines.push(slice.map(cols => '    (' + cols.join(', ') + ')').join(',\n') + ';');
}
lines.push('COMMIT;');
lines.push('');
lines.push('-- rows: ' + rows.length + ' (FedEx ' + stats.FDX + ', UPS ' + stats.UPS + ', QC ' + stats.QC + ', BX ' + stats.BX + ')');
lines.push('-- suspended (is_active = 0): ' + (suspended.join(', ') || 'none'));
lines.push('');

fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log('wrote ' + OUT);
console.log('rows ' + rows.length + ' = FedEx ' + stats.FDX + ', UPS ' + stats.UPS + ', QC ' + stats.QC + ', BX ' + stats.BX);
console.log('suspended: ' + (suspended.join(', ') || 'none'));
