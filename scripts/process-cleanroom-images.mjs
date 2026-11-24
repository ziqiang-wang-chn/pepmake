#!/usr/bin/env node
/**
 * process-cleanroom-images.mjs
 * ---------------------------------------------------------------------------
 * Turns raw facility photos into the portrait cards used by the
 * "Sterile Cleanroom & Standards" grid on the home page.
 *
 * Per photo:
 *   1. Auto-orients by EXIF and strips all metadata (device, dates, GPS).
 *   2. Crops to a 3:4 portrait frame (configurable per image).
 *   3. Softens regions that carry third-party signage, company names, hand-
 *      written shelf notes or machine labels, so the card reads clean and no
 *      other company's name ships on our page.
 *   4. Light grading: slight lift in brightness, contrast and saturation.
 *   5. Composites the diagonal PEPMAKE.COM watermark used across /chejian.
 *   6. Writes 900x1200 WebP.
 *
 * Usage:
 *   node scripts/process-cleanroom-images.mjs
 *   node scripts/process-cleanroom-images.mjs --config content/cleanroom-images.json
 *   node scripts/process-cleanroom-images.mjs --dry
 *
 * Config format (croppings and soft regions are in AUTO-ORIENTED source pixels):
 *   {
 *     "items": [{
 *       "id": "chejian-5",
 *       "src": "F:/oneDrive/work/工厂图/foo.jpg",
 *       "crop": [x, y, width, height],
 *       "soften": [[x, y, width, height, sigma], ...]
 *     }]
 *   }
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_W = 900;
const OUT_H = 1200;

function parseArgs(argv) {
    const out = { config: 'content/cleanroom-images.json', dry: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--config') out.config = argv[++i];
        else if (a === '--dry') out.dry = true;
    }
    return out;
}

/** Diagonal PEPMAKE.COM overlay, matching the existing /chejian cards. */
function watermarkSvg(w, h) {
    const size = Math.round(w * 0.105);
    return Buffer.from(`<svg width="${w}" height="${h}">
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle"
              transform="rotate(-30 ${w / 2} ${h / 2})"
              font-family="Arial, Helvetica, sans-serif" font-weight="700"
              font-size="${size}" letter-spacing="${Math.round(size * 0.02)}"
              fill="#ffffff" fill-opacity="0.42"
              stroke="rgba(0,0,0,0.08)" stroke-width="${Math.round(size * 0.008)}">PEPMAKE.COM</text>
    </svg>`);
}

/** Gaussian-soften the given regions so signage and clutter stop reading as text.
 *  Regions are given in SOURCE pixels and mapped onto the resized card here, so
 *  the blur strength is the same whatever the crop size was. */
async function softenRegions(buf, regions) {
    if (!regions || !regions.length) return buf;
    const overlays = [];
    for (const [x, y, w, h, sigma = 10] of regions) {
        const left = Math.max(0, Math.min(Math.round(x), OUT_W - 1));
        const top = Math.max(0, Math.min(Math.round(y), OUT_H - 1));
        const width = Math.max(1, Math.min(Math.round(w), OUT_W - left));
        const height = Math.max(1, Math.min(Math.round(h), OUT_H - top));
        const patch = await sharp(buf).extract({ left, top, width, height }).blur(sigma).toBuffer();
        overlays.push({ input: patch, left, top });
    }
    return sharp(buf).composite(overlays).toBuffer();
}

/** Map a [x, y, w, h, sigma] region from cropped-source pixels to card pixels. */
function mapRegion(region, crop, cropped) {
    const [x, y, w, h, sigma] = region;
    const sx = OUT_W / cropped.width;
    const sy = OUT_H / cropped.height;
    return [(x - (crop ? crop[0] : 0)) * sx, (y - (crop ? crop[1] : 0)) * sy, w * sx, h * sy, sigma];
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const config = JSON.parse(await fs.readFile(path.resolve(args.config), 'utf8'));

    for (const item of config.items) {
        const srcPath = path.resolve(item.src);

        let meta;
        try {
            meta = await sharp(srcPath).metadata();
        } catch (err) {
            console.error(`skip ${item.id}: unreadable (${err.message})`);
            continue;
        }

        // Auto-orient first; every coordinate in the config is source-oriented.
        let buf = await sharp(srcPath).rotate().toBuffer();
        const oriented = await sharp(buf).metadata();

        if (item.crop) {
            const [cx, cy, cw, ch] = item.crop;
            if (cx + cw > oriented.width || cy + ch > oriented.height) {
                console.error(`skip ${item.id}: crop ${item.crop} exceeds ${oriented.width}x${oriented.height}`);
                continue;
            }
            buf = await sharp(buf).extract({ left: cx, top: cy, width: cw, height: ch }).toBuffer();
        }

        const cropped = await sharp(buf).metadata();

        const resized = await sharp(buf)
            .resize(OUT_W, OUT_H, { fit: 'cover', position: 'attention' })
            .toBuffer();

        const mapped = (item.soften || []).map((r) => mapRegion(r, item.crop, cropped));
        buf = await softenRegions(resized, mapped);

        const body = await sharp(buf)
            .modulate({ brightness: item.brightness ?? 1.03, saturation: item.saturation ?? 1.06 })
            .linear(item.contrast ?? 1.06, item.offset ?? -6)
            .sharpen({ sigma: 0.8 })
            .toBuffer();

        const final = await sharp(body)
            .composite([{ input: watermarkSvg(OUT_W, OUT_H), blend: 'over' }])
            .webp({ quality: 82, effort: 5 })
            .toBuffer();

        const outPath = path.join(path.resolve(config.output), `${item.id}.webp`);
        if (args.dry) {
            console.log(`${item.id}  ${cropped.width}x${cropped.height} -> ${OUT_W}x${OUT_H}  (dry run)`);
            continue;
        }
        await fs.mkdir(path.dirname(outPath), { recursive: true });
        await fs.writeFile(outPath, final);
        console.log(`${item.id}  ${cropped.width}x${cropped.height} -> ${OUT_W}x${OUT_H}  ${Math.round(final.length / 1024)} KB`);
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
