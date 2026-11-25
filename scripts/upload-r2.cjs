const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const files = [];
function walk(dir, rel) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, path.join(rel, e.name));
        else files.push([path.join(rel, e.name), p]);
    }
}
walk(path.join('dist', 'optimized', 'r2'), '');
console.log('Uploading ' + files.length + ' objects to pepmake-assets ...');
let done = 0, failed = 0;
for (const [rel, local] of files) {
    const key = rel.replace(/\\/g, '/');
    try {
        execFileSync('npx', ['--no-install', 'wrangler', 'r2', 'object', 'put',
            'pepmake-assets/' + key, '--file', local, '--content-type', 'image/webp',
            '--remote', '--force'], { stdio: 'pipe', shell: true });
        done++;
        if (done % 10 === 0 || done === files.length) console.log(done + '/' + files.length + ' uploaded');
    } catch (e) {
        failed++;
        console.error('[FAIL]', key, String(e.message).slice(0, 150));
    }
}
console.log('UPLOAD DONE: ' + done + ' ok, ' + failed + ' failed');
process.exit(failed ? 2 : 0);
