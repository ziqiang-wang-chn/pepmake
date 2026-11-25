import assert from 'node:assert/strict';
import { onRequest } from '../functions/_middleware.js';

const SNAPSHOT = '<!DOCTYPE html><html><head><title>x</title></head><body><div id="root">SNAP</div></body></html>';

function mockContext(pathname, userAgent, nextResponse) {
    const request = new Request('https://pepmake.com' + pathname, { headers: { 'User-Agent': userAgent } });
    return {
        request,
        env: {
            ALLOWED_ORIGIN: 'https://pepmake.com',
            ASSETS: { fetch: async () => new Response(SNAPSHOT, { status: 200 }) },
        },
        next: async () => nextResponse ?? new Response('SPA', { status: 200 }),
    };
}

const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
const UA_GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
let passed = 0;
function ok(name, cond) { assert.ok(cond, name); passed++; console.log('PASS', name); }

// 1. browser UA gets prerendered snapshot at /
{
    const res = await onRequest(mockContext('/', UA_CHROME));
    ok('browser gets snapshot at /', (await res.text()).includes('SNAP'));
    ok('snapshot content-type', res.headers.get('Content-Type') === 'text/html; charset=utf-8');
    ok('snapshot cache revalidate', res.headers.get('Cache-Control') === 'public, max-age=0, must-revalidate');
    ok('snapshot xfo', res.headers.get('X-Frame-Options') === 'DENY');
}
// 2. crawler UA also gets snapshot (kept working)
{
    const res = await onRequest(mockContext('/', UA_GOOGLEBOT));
    ok('crawler gets snapshot at /', (await res.text()).includes('SNAP'));
}
// 3. nested prerender route serves snapshot to browser
{
    const res = await onRequest(mockContext('/products', UA_CHROME));
    ok('nested route snapshot', (await res.text()).includes('SNAP'));
}
// 4. /api passthrough unchanged + security headers
{
    const next = new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    const res = await onRequest(mockContext('/api/products', UA_CHROME, next));
    ok('api passthrough body', (await res.text()) === '{"ok":true}');
    ok('api security headers', res.headers.get('X-Frame-Options') === 'DENY');
}
// 5. unknown top-level route 404
{
    const res = await onRequest(mockContext('/definitely-unknown-xyz', UA_CHROME));
    ok('unknown route 404', res.status === 404);
}
// 6. direct /prerender/ access blocked
{
    const res = await onRequest(mockContext('/prerender/index.html', UA_CHROME));
    ok('prerender tree blocked', res.status === 404);
}
// 7. asset path falls through to next (no snapshot)
{
    const res = await onRequest(mockContext('/assets/index-abc.js', UA_CHROME));
    ok('asset falls through to next', (await res.text()) === 'SPA');
}
console.log('MIDDLEWARE TESTS: ' + passed + ' passed');
