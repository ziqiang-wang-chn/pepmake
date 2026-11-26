/**
 * Article translation gap inventory / backfill driver.
 *
 *   node scripts/backfill-article-translations.mjs                 # report to stdout
 *   node scripts/backfill-article-translations.mjs --json          # machine output
 *   node scripts/backfill-article-translations.mjs --write-report  # also write reports/article-translation-gaps.json
 *   node scripts/backfill-article-translations.mjs --apply --limit 5
 *
 * `--apply` calls the same DeepSeek path as the admin API and therefore needs
 * DEEPSEEK_API_KEY in the environment. It writes only to the local SQLite
 * mirror (never to Cloudflare).
 */
import fs from 'node:fs';
import path from 'node:path';
import { openLocalDb } from './lib/local-d1.mjs';
import { backfillTranslations, translationGaps } from '../functions/_utils/article-backfill.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const DB_PATH = process.env.PEPMAKE_DB || path.join(ROOT, 'data', 'pepmake-local.sqlite');
const REPORT = path.join(ROOT, 'reports', 'article-translation-gaps.json');

if (!fs.existsSync(DB_PATH)) {
    console.error('Local database not found:', DB_PATH, '— run `node scripts/local-db.mjs` first.');
    process.exit(1);
}

const { database } = openLocalDb(DB_PATH);
const apply = process.argv.includes('--apply');
const args = process.argv.slice(2);
const limitIndex = args.indexOf('--limit');
const limit = limitIndex >= 0 ? Number(args[limitIndex + 1]) : 5;

let report;
if (apply) {
    const env = { DB: database, DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY };
    try {
        const result = await backfillTranslations(env, { limit });
        report = result.gaps;
        console.log('backfilled:', result.done.length, 'failed:', result.failed.length, 'remaining:', result.remaining);
        for (const item of result.done) console.log('  ✓', item.slug, item.locale);
        for (const item of result.failed) console.error('  ✗', item.slug, item.locale, '→', item.error);
    } catch (error) {
        console.error('backfill unavailable:', error.message);
        process.exit(1);
    }
} else {
    report = await translationGaps(database);
}

if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
} else {
    const { totals } = report;
    console.log(`articles: ${totals.articles} | complete: ${totals.complete} | incomplete: ${totals.incomplete}`);
    console.log(`missing translations: ${totals.missingTranslations} | stale: ${totals.staleTranslations}`);
    for (const article of report.articles) {
        const parts = [];
        if (article.missing.length) parts.push('missing ' + article.missing.join('/'));
        if (article.stale.length) parts.push('stale ' + article.stale.join('/'));
        console.log(`  ${article.slug} — ${parts.join(', ')}`);
    }
}

if (process.argv.includes('--write-report')) {
    fs.mkdirSync(path.dirname(REPORT), { recursive: true });
    fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
    console.log('written:', path.relative(ROOT, REPORT));
}
