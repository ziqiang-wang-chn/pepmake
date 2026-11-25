const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const stagingDir = path.join(require('node:os').tmpdir(), 'pepmake-image-migration');
const run = promisify(execFile);
const bucket = 'pepmake-assets';
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

async function main() {
    const files = ['favicon.svg', 'images/hero_pepmake_lab_kit.webp',
        'images/cap-chart-p01-13mm.webp', 'images/cap-chart-p01-13mm.png'];
    for (const dir of ['images/feedback', 'images/proof', 'research', 'chejian']) {
        for (const name of await fs.readdir(path.join(publicDir, dir))) {
            if (mime[path.extname(name)]) files.push(`${dir}/${name}`);
        }
    }
    const external = [];
    const media = await fs.readFile(path.join(root, 'src/components/PressMarquee.jsx'), 'utf8');
    for (const [, domain] of media.matchAll(/domain: '([^']+)'/g)) {
        const source = new URL('https://t3.gstatic.com/faviconV2');
        source.search = new URLSearchParams({
            client: 'SOCIAL', type: 'FAVICON', fallback_opts: 'TYPE,SIZE,URL',
            url: `https://${domain}`, size: '128',
        });
        const url = domain === 'reuters.com' ? 'https://www.reutersagency.com/favicon.ico' : source.href;
        external.push([`media/${domain}.webp`, url, 128]);
    }
    const { default: config } = await import('../src/config/contactConfig.js');
    for (const video of config.factoryVideos) {
        external.push([`video/${video.youtubeId}.webp`, `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`, 480]);
    }
    if (!process.argv.includes('--upload')) {
        console.log(`${files.length} local images, ${external.length} external images`);
        return;
    }
    const wrangler = path.join(root, 'node_modules/wrangler/bin/wrangler.js');
    async function upload(key, local) {
        const result = await run(process.execPath, [wrangler, 'r2', 'object', 'put',
            `${bucket}/${key}`, '--remote', '--file', local, '--content-type', mime[path.extname(key)]],
        { cwd: root, encoding: 'utf8' });
        if (/\[ERROR\]|✘/.test(result.stderr)) {
            throw new Error(result.stderr.trim());
        }
        console.log(`Uploaded ${key}`);
    }
    const onlyPrefix = process.argv.find(arg => arg.startsWith('--prefix='))?.slice('--prefix='.length);
    const externalOnly = process.argv.includes('--external-only') || onlyPrefix;
    const jobs = (externalOnly ? [] : files.map(key => [key, path.join(publicDir, key)]))
        .concat(external.filter(([key]) => !onlyPrefix || key.startsWith(onlyPrefix))
            .map(([key, url, width]) => [key, null, url, width]));
    let failed = 0;
    while (jobs.length) {
        await Promise.all(jobs.splice(0, 5).map(async ([key, local, url, width]) => {
            try {
                if (url) {
                    const { stdout } = await run('curl', ['--fail', '--silent', '--show-error',
                        '--location', '--max-time', '12', '--retry', '1', url],
                    { encoding: 'buffer', maxBuffer: 2 * 1024 * 1024 });
                    local = path.join(stagingDir, key);
                    await fs.mkdir(path.dirname(local), { recursive: true });
                    await sharp(stdout)
                        .resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(local);
                }
                await upload(key, local);
            } catch (error) {
                failed++;
                console.error(`${key}: ${error.message}`);
            }
        }));
    }
    if (failed) process.exitCode = 1;
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
