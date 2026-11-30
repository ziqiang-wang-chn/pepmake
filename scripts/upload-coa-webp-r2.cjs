const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');

const execFileAsync = promisify(execFile);
const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'public', 'r2', 'coa', 'webp');
const bucket = 'pepmake-assets';
const dryRun = process.argv.includes('--dry-run');

async function main() {
    const files = fs.readdirSync(sourceDir).filter(name => /\.webp$/i.test(name));
    console.log(`${files.length} COA webp files ready for R2 upload${dryRun ? ' (dry run)' : ''}.`);

    let done = 0;
    let failed = 0;

    for (const file of files) {
        const local = path.join(sourceDir, file);
        const key = `coa/webp/${file}`;
        if (dryRun) {
            console.log(`[dry-run] ${bucket}/${key}`);
            continue;
        }
        try {
            const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
            await execFileAsync(process.execPath, [
                wrangler,
                'r2',
                'object',
                'put',
                `${bucket}/${key}`,
                '--remote',
                '--file', local,
                '--content-type', 'image/webp',
                '--force',
            ], { cwd: root, encoding: 'utf8' });
            done += 1;
            console.log(`Uploaded ${key}`);
        } catch (error) {
            failed += 1;
            console.error(`Failed ${key}: ${error.message}`);
        }
    }

    console.log(`COA webp upload finished: ${done} ok, ${failed} failed.`);
    if (failed) process.exit(1);
}

main().catch(error => {
    console.error(error.message);
    process.exit(1);
});
