/**
 * D1-backed rate limiting.
 *
 * In-memory Maps do not work in Cloudflare Workers: requests are spread across
 * many isolates, so each isolate sees only a fraction of the traffic and the
 * limit is trivially bypassed. Persisting counters in D1 makes the limit
 * global and effective.
 */

async function ensureTable(env) {
    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS rate_limits (
            key TEXT PRIMARY KEY,
            window_start INTEGER NOT NULL,
            count INTEGER NOT NULL DEFAULT 0,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();
}

/**
 * Returns true if the action is allowed, false if rate-limited.
 * @param {*} env
 * @param {string} action  e.g. 'partner-signup'
 * @param {string} ip
 * @param {number} max  max requests per window
 * @param {number} windowSeconds
 */
export async function checkRateLimit(env, action, ip, max, windowSeconds) {
    if (!env?.DB) return true;
    await ensureTable(env);

    const key = `${action}:${String(ip || 'unknown')}`;
    const now = Math.floor(Date.now() / 1000);
    const cutoff = now - windowSeconds;

    const row = await env.DB.prepare(
        `SELECT window_start, count FROM rate_limits WHERE key = ? LIMIT 1`
    ).bind(key).first();

    if (!row || row.window_start < cutoff) {
        // New window: reset the counter (atomic upsert guarded by the WHERE
        // clause so a concurrent reset does not clobber a fresh window).
        await env.DB.prepare(`
            INSERT INTO rate_limits (key, window_start, count, updated_at)
            VALUES (?, ?, 1, datetime('now'))
            ON CONFLICT(key) DO UPDATE SET
                window_start = excluded.window_start,
                count = 1,
                updated_at = datetime('now')
            WHERE rate_limits.window_start < excluded.window_start
        `).bind(key, now).run();
        return true;
    }

    if (Number(row.count) >= max) return false;

    // Atomic increment; re-check the limit inside the UPDATE so concurrent
    // requests cannot all pass the check above.
    const result = await env.DB.prepare(`
        UPDATE rate_limits SET count = count + 1, updated_at = datetime('now')
        WHERE key = ? AND count < ?
    `).bind(key, max).run();
    return (result.meta?.changes || 0) > 0;
}
