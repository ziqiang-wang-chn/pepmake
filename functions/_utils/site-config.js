/**
 * Centralized site configuration.
 * Values are resolved in this order:
 *   1. Environment variable (env.CONFIG_KEY)
 *   2. D1 site_config table
 *
 * There are no hardcoded defaults. All configuration lives online.
 * Seed the site_config table with sql/seed-site-config.sql before deploying.
 */

// ── In-memory cache ──
let _cache = null;
let _cacheExpires = 0;
let _loading = null; // deduplicate concurrent cold-start queries
const CACHE_TTL = 5_000; // 5 seconds — D1 changes propagate fast

/**
 * Load all config from D1 site_config table.
 * Deduplicates concurrent cold-start requests.
 */
async function loadFromDB(env) {
    if (_cache && Date.now() < _cacheExpires) return _cache;
    if (_loading) return _loading; // wait for in-flight query

    _loading = (async () => {
        const config = {};
        try {
            const rows = await env.DB.prepare(
                `SELECT key, value FROM site_config`
            ).all();
            for (const row of (rows.results || [])) {
                config[row.key] = row.value;
            }
        } catch (e) {
            console.error('[site-config] DB load failed:', e.message);
        }
        _cache = config;
        _cacheExpires = Date.now() + CACHE_TTL;
        _loading = null;
        return config;
    })();

    return _loading;
}

/**
 * Get a config value. Checks: env var → D1 site_config.
 * Returns undefined if not found in either place.
 */
export async function getConfig(env, key) {
    // 1. Try env var
    if (env && env[key] !== undefined) return env[key];

    // 2. Try D1 site_config (cached)
    if (env && env.DB) {
        const dbConfig = await loadFromDB(env);
        if (dbConfig[key] !== undefined) return dbConfig[key];
    }

    return undefined;
}

/**
 * Get a numeric config value. Returns NaN if not configured.
 */
export async function getNumber(env, key) {
    const val = await getConfig(env, key);
    if (val === undefined) return NaN;
    return parseFloat(val);
}

/**
 * Get the canonical site URL (site_config SITE_URL → env SITE_URL → default).
 */
export async function getSiteUrl(env) {
    return (await getConfig(env, 'SITE_URL')) || 'https://pepmake.com';
}

/**
 * Invalidate the in-memory cache (call after updating site_config).
 */
export function invalidateCache() {
    _cache = null;
    _cacheExpires = 0;
}
