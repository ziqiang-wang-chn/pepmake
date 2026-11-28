/**
 * Activate a test partner without a mailbox.
 *
 * Production signup stores status='pending' plus a 24h verification token and
 * mails the link. When the tester has no inbox in front of them, flipping the
 * row is the least invasive way in: it touches exactly one partner record that
 * the test created seconds earlier.
 *
 *   node tests/partner-e2e/activate-partner.mjs e2e+1750000000@example.com
 *
 * Env:
 *   D1_DATABASE   default pepmake-db
 *   ALLOW_NON_TEST=1  allow a non-test-looking address (refused by default)
 */
import { spawnSync } from 'node:child_process';

const email = (process.argv[2] || '').trim();
if (!email) {
    console.error('usage: node tests/partner-e2e/activate-partner.mjs <partner-email>');
    process.exit(2);
}

const looksLikeTest = /e2e/i.test(email) || /@example\.(com|org|net)$/i.test(email);
if (!looksLikeTest && process.env.ALLOW_NON_TEST !== '1') {
    console.error('refusing to touch "' + email + '": not a test-looking address (set ALLOW_NON_TEST=1 to override)');
    process.exit(2);
}

const db = process.env.D1_DATABASE || 'pepmake-db';
const sqlEmail = email.replace(/'/g, "''");
const sql = "UPDATE partners SET status='active', verification_token=NULL WHERE lower(email)=lower('" + sqlEmail + "')";

const run = spawnSync(
    'npx wrangler d1 execute ' + db + ' --remote --command ' + JSON.stringify(sql),
    { shell: true, encoding: 'utf8' },
);
if (run.status !== 0) {
    console.error('wrangler failed:\n' + (run.stderr || run.stdout || '').slice(0, 800));
    process.exit(1);
}

const check = spawnSync(
    'npx wrangler d1 execute ' + db + ' --remote --json --command ' +
    JSON.stringify("SELECT id, email, status FROM partners WHERE lower(email)=lower('" + sqlEmail + "') LIMIT 1"),
    { shell: true, encoding: 'utf8' },
);
const raw = (check.stdout || '').trim();
let rows = [];
try {
    const parsed = JSON.parse(raw);
    rows = Array.isArray(parsed) ? (parsed[0]?.results ?? []) : (parsed.results ?? []);
} catch {
    console.error('could not parse wrangler output: ' + raw.slice(0, 400));
    process.exit(1);
}
if (!rows.length) {
    console.error('no partner row found for ' + email);
    process.exit(1);
}
console.log(JSON.stringify({ email, status: rows[0].status, id: rows[0].id }, null, 2));
if (rows[0].status !== 'active') process.exit(1);
