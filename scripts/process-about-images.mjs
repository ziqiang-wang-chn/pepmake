#!/usr/bin/env node
/**
 * process-about-images.mjs
 * Turns the raw facility photos into the About page image set on R2.
 *
 * Per photo:
 *   1. Auto-orients by EXIF and strips all metadata (device, dates, GPS).
 *   2. Crops to the frame the About grid expects (3:4 portrait or 4:3 wide).
 *   3. Softens regions that carry third-party signage / machine labels /
 *      packed-carton markings, so no other company name ships on our page.
 *   4. Light grading (brightness / saturation lift).
 *   5. Composites the PEPMAKE.COM watermark used across /chejian.
 *   6. Writes WebP at two widths, then uploads to R2 bucket pepmake-assets
 *      under about/<id>@1600.webp and about/<id>@800.webp.
 *
 * Usage:
 *   node scripts/process-about-images.mjs            # render + upload
 *   node scripts/process-about-images.mjs --dry      # render only
 *   node scripts/process-about-images.mjs --no-upload
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const CONFIG = 'content/about-images.json';
const OUT_DIR = 'dist/optimized/r2/about';
const BUCKET = 'pepmake-assets';
const R2_PREFIX = 'about';

function parseArgs(argv) {
    const out = { dry: false, upload: true };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--dry') out.dry = true;
        else if (a === '--no-upload') out.upload = false;
    }
    return out;
}

function watermarkSvg(w, h) {
    const size = Math.round(w * 0.085);
    return Buffer.from(`<svg width="${w}" height="${h}">
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle"
              transform="rotate(-30 ${w / 2} ${h / 2})"
              font-family="Arial, Helvetica, sans-serif" font-weight="700"
              font-size="${size}" letter-spacing="${Math.round(size * 0.02)}"
              fill="#ffffff" fill-opacity="0.30"
              stroke="rgba(0,0,0,0.06)" stroke-width="${Math.round(size * 0.008)}">PEPMAKE.COM</text>
    </svg>`);
}

async function render(item, outDir) {
    const src = path.resolve(item.src);
    const meta = await sharp(src).metadata();
    const rotated = (meta.orientation || 1) >= 5;
    const srcW = rotated ? meta.height : meta.width;
    const srcH = rotated ? meta.width : meta.height;

    let img = sharp(src, { failOn: 'none' }).rotate().withMetadata({});

    if (Array.isArray(item.crop)) {
        const [x, y, w, h] = item.crop;
        const clamped = {
            left: Math.max(0, Math.round(x)),
            top: Math.max(0, Math.round(y)),
            width: Math.min(Math.round(w), srcW - Math.max(0, Math.round(x))),
            height: Math.min(Math.round(h), srcH - Math.max(0, Math.round(y))),
        };
        img = img.extract(clamped);
    }

    let buf = await img.toBuffer();

    for (const [x, y, w, h, sigma = 12] of item.soften || []) {
        const region = await sharp(buf)
            .extract({
                left: Math.max(0, Math.round(x)),
                top: Math.max(0, Math.round(y)),
                width: Math.max(1, Math.round(w)),
                height: Math.max(1, Math.round(h)),
            })
            .blur(sigma)
            .toBuffer();
        buf = await sharp(buf)
            .composite([{ input: region, left: Math.round(x), top: Math.round(y) }])
            .toBuffer();
    }

    const outputs = [];
    for (const targetW of item.widths || [1600]) {
        const targetH = Math.round((targetW * item.ratio[1]) / item.ratio[0]);
        const overlay = Buffer.from(watermarkSvg(targetW, targetH));
        const file = path.join(outDir, `${item.id}@${targetW}.webp`);
        await sharp(buf)
            .resize(targetW, targetH, { fit: 'cover', position: 'attention' })
            .composite([{ input: overlay }])
            .webp({ quality: 82, effort: 5 })
            .toFile(file);
        outputs.push(file);
    }
    return outputs;
}

function upload(file, key) {
    execFileSync('npx', [
        '--no-install', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${key}`,
        '--file', file, '--content-type', 'image/webp', '--remote', '--force',
    ], { stdio: 'inherit', shell: process.platform === 'win32' });
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const cfg = JSON.parse(await fs.readFile(CONFIG, 'utf8'));
    await fs.mkdir(OUT_DIR, { recursive: true });

    for (const item of cfg.items) {
        const files = await render(item, OUT_DIR);
        for (const file of files) {
            const name = path.basename(file);
            const key = `${R2_PREFIX}/${name}`;
            console.log('•', key, Math.round((await fs.stat(file)).size / 1024) + 'KB');
            if (!args.dry && args.upload) upload(file, key);
        }
    }
    console.log(args.dry || !args.upload ? 'rendered (no upload)' : 'done');
}

main().catch(err => { console.error(err); process.exit(1); });
