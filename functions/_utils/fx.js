import { getNumber } from './site-config.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_RATE = 6.75;
const MIN_RATE = 5;
const MAX_RATE = 9;

function validRate(value) {
    const rate = Number(value);
    return Number.isFinite(rate) && rate >= MIN_RATE && rate <= MAX_RATE ? rate : null;
}

async function fetchYahoo() {
    const response = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/CNY=X?interval=1m&range=1d', {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PepMakeRate/1.0)' },
        signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const meta = data?.chart?.result?.[0]?.meta;
    const rate = validRate(meta?.regularMarketPrice);
    if (!rate) return null;
    const providerTime = Number(meta?.regularMarketTime);
    return {
        rate,
        source: 'Yahoo Finance USD/CNY',
        providerTime: Number.isFinite(providerTime) ? providerTime : null,
    };
}

async function fetchErApi() {
    const response = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const rate = validRate(data?.rates?.CNY);
    if (!rate) return null;
    return {
        rate,
        source: 'open.er-api.com USD/CNY',
        providerTime: data?.time_last_update_unix || null,
    };
}

async function readCache(env) {
    try {
        const row = await env.DB.prepare(
            'SELECT rate, source, provider_time, fetched_at FROM fx_rates WHERE pair = ? LIMIT 1'
        ).bind('USD/CNY').first();
        if (!row || !validRate(row.rate)) return null;
        return {
            rate: Number(row.rate),
            source: row.source || 'D1 cached rate',
            providerTime: Number(row.provider_time) || null,
            fetchedAt: Number(row.fetched_at) * 1000 || 0,
        };
    } catch {
        return null;
    }
}

async function writeCache(env, result) {
    try {
        await env.DB.prepare(`
            INSERT INTO fx_rates (pair, rate, source, provider_time, fetched_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(pair) DO UPDATE SET
                rate = excluded.rate,
                source = excluded.source,
                provider_time = excluded.provider_time,
                fetched_at = excluded.fetched_at
        `).bind('USD/CNY', result.rate, result.source, result.providerTime, Math.floor(Date.now() / 1000)).run();
    } catch (err) {
        console.warn('[FX] Cache write unavailable:', err.message);
    }
}

export async function getExchangeRate(env) {
    const cached = await readCache(env);
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        return {
            rate: cached.rate,
            source: cached.source,
            providerTime: cached.providerTime,
            fetchedAt: cached.fetchedAt,
            stale: false,
        };
    }

    let live = null;
    try {
        const [yahoo, erApi] = await Promise.allSettled([fetchYahoo(), fetchErApi()]);
        live = yahoo.status === 'fulfilled' && yahoo.value ? yahoo.value : erApi.status === 'fulfilled' ? erApi.value : null;
    } catch (err) {
        console.warn('[FX] Live lookup failed:', err.message);
    }

    if (live) {
        const fetchedAt = Date.now();
        await writeCache(env, live);
        return { ...live, fetchedAt, stale: false };
    }

    if (cached) {
        return { ...cached, stale: true };
    }

    const configured = validRate(await getNumber(env, 'EXCHANGE_RATE_USD_RMB'));
    return {
        rate: configured || DEFAULT_RATE,
        source: configured ? 'site_config fallback' : 'built-in fallback',
        providerTime: null,
        fetchedAt: 0,
        stale: true,
    };
}
