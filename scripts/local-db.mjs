/**
 * Build the local SQLite mirror used for offline QA of the English
 * storefront (products, articles, translation tables).
 *
 * Everything happens on this machine: schema.sql + the article-publication
 * migrations are applied to data/pepmake-local.sqlite, then the catalog seed
 * files are loaded. The production D1 database is never contacted.
 *
 * Usage:
 *   node scripts/local-db.mjs            # (re)create the database
 *   node scripts/local-db.mjs --stats    # report table sizes only
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(import.meta.dirname, '..');
const DB_PATH = process.env.PEPMAKE_DB || path.join(ROOT, 'data', 'pepmake-local.sqlite');

const FILES = [
    'migrate-article-publication.sql',
    'migrate-article-publication-en-only.sql',
    'migrate-article-publication-en-only-cleanup.sql',
    'migrate-article-seo-keywords.sql',
    'migrate-coa-records.sql',
    'migrate-coa-lab-fields.sql',
    'seed-site-config.sql',
    'import_products_only.sql',
    'import_specs_only.sql',
    'seed-coa-records.sql',
    'content_batch_final.sql',
];

// Columns/tables that later migrations add in production but that the older
// seed files already expect. Applied before the seeds, ignored when present.
const COMPAT = [
    'ALTER TABLE product_specs ADD COLUMN cost_rmb REAL DEFAULT 0',
    'ALTER TABLE product_specs ADD COLUMN cost_usd REAL DEFAULT 0',
    'CREATE TABLE IF NOT EXISTS site_config (key TEXT PRIMARY KEY, value TEXT NOT NULL, description TEXT)',
];

const stats = db => {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all()
        .map(row => row.name);
    const counts = {};
    for (const table of tables) {
        try {
            counts[table] = db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
        } catch {
            counts[table] = 'n/a';
        }
    }
    return counts;
};

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
if (!process.argv.includes('--stats')) {
    if (fs.existsSync(DB_PATH)) fs.rmSync(DB_PATH);
    const db = new DatabaseSync(DB_PATH);
    try {
        db.exec(fs.readFileSync(path.join(ROOT, 'sql', 'schema.sql'), 'utf8'));
        console.log('applied   schema.sql');
    } catch (error) {
        console.error('FAILED    schema.sql →', error.message);
    }
    for (const statement of COMPAT) {
        try {
            db.exec(statement);
        } catch (error) {
            if (!/duplicate column|already exists/i.test(error.message)) console.error('COMPAT failed:', error.message);
        }
    }
    for (const file of FILES) {
        const sql = fs.readFileSync(path.join(ROOT, 'sql', file), 'utf8');
        try {
            db.exec(sql);
            console.log('applied  ', file);
        } catch (error) {
            if (!/duplicate column|already exists/i.test(error.message)) console.error('FAILED   ', file, '→', error.message);
            else console.log('skipped  ', file, '(already applied by schema.sql)');
        }
    }
    console.log('\ncounts:', JSON.stringify(stats(db)));
    db.close();
    console.log('local database:', DB_PATH);
} else {
    const db = new DatabaseSync(DB_PATH);
    console.log(JSON.stringify(stats(db), null, 2));
    db.close();
}
