/**
 * Small adapter that lets Cloudflare-style functions code run against a local
 * SQLite file (`data/pepmake-local.sqlite`). Async `prepare().bind().first()/
 * all()/run()` and `batch()` mimic the D1 API closely enough for the scripts
 * and unit tests in this repository.
 */
import { DatabaseSync } from 'node:sqlite';

export function openLocalDb(file) {
    const sqlite = new DatabaseSync(file);
    const database = {
        prepare(sql) {
            const statement = sqlite.prepare(sql);
            const bind = (...params) => ({
                first: async () => statement.get(...params),
                all: async () => ({ results: statement.all(...params) }),
                run: async () => ({ meta: statement.run(...params) }),
            });
            return { ...bind(), bind };
        },
        async batch(statements) {
            sqlite.exec('BEGIN');
            try {
                const results = [];
                for (const statement of statements) results.push(await (statement.all || statement.run)());
                sqlite.exec('COMMIT');
                return results;
            } catch (error) {
                sqlite.exec('ROLLBACK');
                throw error;
            }
        },
        raw: sqlite,
    };
    return { database, sqlite };
}
