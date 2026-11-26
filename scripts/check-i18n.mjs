/**
 * Dictionary coverage gate.
 *
 *   node scripts/check-i18n.mjs            # human summary, exit 1 when a locale is incomplete
 *   node scripts/check-i18n.mjs --json     # machine-readable report (used by the fill workflow)
 *   node scripts/check-i18n.mjs --missing pt   # dump missing keys of one locale
 *
 * Every public UI string lives in src/i18n/<locale>.js. A key that exists in
 * English but not in a locale means an untranslated public page, which is an
 * acceptance failure — not a warning.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const LOCALES = ['en', 'es', 'pt', 'fr', 'de'];

async function loadDictionary(locale) {
    const file = path.resolve(`src/i18n/${locale}.js`);
    const module = await import(new URL(`file://${file}`).href + '?t=' + Date.now());
    return module.default;
}

const args = process.argv.slice(2);
const jsonOut = args.includes('--json');
const missingArgIndex = args.indexOf('--missing');
const missingArg = missingArgIndex > -1 ? args[missingArgIndex + 1] : null;

const entries = await Promise.all(LOCALES.map(async locale => [locale, await loadDictionary(locale)]));
const dictionaries = Object.fromEntries(entries);
const englishKeys = Object.keys(dictionaries.en);

const report = { englishKeys: englishKeys.length, locales: {} };
for (const locale of LOCALES) {
    const dict = dictionaries[locale];
    const keys = Object.keys(dict);
    const missing = englishKeys.filter(key => !(key in dict));
    const empty = keys.filter(key => {
        const value = dict[key];
        return value === undefined || value === null || (typeof value === 'string' && !value.trim());
    });
    const extra = keys.filter(key => !(key in dictionaries.en));
    report.locales[locale] = {
        translated: keys.length - empty.length,
        missing: missing.length,
        empty: empty.length,
        extra,
        missingKeys: missing,
        emptyKeys: empty,
    };
}

if (missingArg) {
    const locale = report.locales[missingArg];
    if (!locale) {
        console.error(`Unknown locale: ${missingArg}`);
        process.exit(2);
    }
    console.log(locale.missingKeys.join('\n'));
    process.exit(0);
}

if (jsonOut) {
    console.log(JSON.stringify(report, null, 2));
} else {
    console.log(`English keys: ${report.englishKeys}`);
    for (const locale of LOCALES) {
        const entry = report.locales[locale];
        const status = entry.missing === 0 && entry.empty === 0 ? 'OK' : 'INCOMPLETE';
        console.log(`${locale}: ${entry.translated}/${report.englishKeys} translated, missing ${entry.missing}, empty ${entry.empty} — ${status}`);
        if (entry.missing && locale !== 'en') {
            console.log(`   missing: ${entry.missingKeys.slice(0, 12).join(', ')}${entry.missing > 12 ? ` … +${entry.missing - 12}` : ''}`);
        }
        if (entry.extra.length) console.log(`   extra (not in en): ${entry.extra.join(', ')}`);
        if (entry.empty && locale !== 'en') console.log(`   empty: ${entry.emptyKeys.slice(0, 12).join(', ')}`);
    }
}

const incomplete = LOCALES.filter(locale => report.locales[locale].missing || report.locales[locale].empty);
if (incomplete.length) {
    if (!jsonOut) console.log(`\nIncomplete locales: ${incomplete.join(', ')}`);
    process.exit(1);
}
