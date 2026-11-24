#!/usr/bin/env node
/**
 * process-proof-images.mjs
 * ---------------------------------------------------------------------------
 * Turns a folder of raw shipment photos into web-ready dispatch images.
 *
 * What it does, per source photo:
 *   1. Auto-orients by EXIF, then STRIPS all metadata (GPS, camera, dates).
 *      Phone photos routinely carry the shooting location — that must never
 *      leave the machine.
 *   2. Applies privacy masks from a mask file (pixelate, not blur: blur can be
 *      partially reversed, pixelation cannot).
 *   3. Writes three WebP widths (1440 / 960 / 480) — never upscaled.
 *   4. Emits src/data/dispatch-manifest.json with intrinsic sizes so the
 *      <img> tags can declare width/height and avoid layout shift.
 *
 * Usage:
 *   node scripts/process-proof-images.mjs --src "F:\发货图"
 *   node scripts/process-proof-images.mjs --src "..." --mask masks.json
 *
 * Options:
 *   --src    <dir>   folder with raw images            (required)
 *   --out    <dir>   output folder   (default public/images/proof)
 *   --prefix <str>   filename prefix (default "dispatch")
 *   --quality <n>    WebP quality 1-100              (default 82)
 *   --mask   <file>  JSON privacy mask map           (optional)
 *   --dry            list what would be processed, write nothing
 *
 * Mask file format — coordinates are in the AUTO-ORIENTED source photo:
 *   {
 *     "IMG_4821.jpg": [[340, 620, 420, 130, 18]],
 *     "dispatch-002": [[0, 0, 500, 120, 20]]
 *   }
 *   Each region is [x, y, width, height, blockSize?].
 *   Keys may be the source filename OR the output base name.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const WIDTHS = [1440, 960, 480];
const SUPPORTED = /\.(jpe?g|png|webp|tiff?|avif)$/i;

function parseArgs(argv) {
    const out = { out: 'public/images/proof', prefix: 'dispatch', quality: 82, dry: false, mask: null, src: null, manifest: 'src/data/dispatch-manifest.json' };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        const next = () => argv[++i];
        if (a === '--src') out.src = next();
        else if (a === '--out') out.out = next();
        else if (a === '--prefix') out.prefix = next();
        else if (a === '--quality') out.quality = Number(next());
        else if (a === '--mask') out.mask = next();
        else if (a === '--manifest') out.manifest = next();
        else if (a === '--dry') out.dry = true;
        else if (a === '--help' || a === '-h') {
            console.log('See the header of scripts/process-proof-images.mjs for usage.');
            process.exit(0);
        }
    }
    return out;
}

/** Pixelate each region and composite them back in a single pass. */
async function applyMasks(inputBuf, info, regions) {
    if (!regions || !regions.length) return inputBuf;
    const overlays = [];
    for (const region of regions) {
        const [rx, ry, rw, rh, blockSize = 16] = region;
        const left = Math.max(0, Math.min(Math.round(rx), info.width - 1));
        const top = Math.max(0, Math.min(Math.round(ry), info.height - 1));
        const width = Math.max(1, Math.min(Math.round(rw), info.width - left));
        const height = Math.max(1, Math.min(Math.round(rh), info.height - top));
        const block = Math.max(2, Math.round(blockSize));
        // sharp overwrites a previous resize() when chained, so the downscale
        // and the nearest-neighbour upscale must go through an intermediate
        // buffer — otherwise the region is left untouched.
        const regionBuf = await sharp(inputBuf)
            .extract({ left, top, width, height })
            .toBuffer();
        const down = await sharp(regionBuf)
            .resize(Math.max(1, Math.floor(width / block)), Math.max(1, Math.floor(height / block)), { fit: 'fill' })
            .toBuffer();
        const pixelated = await sharp(down)
            .resize(width, height, { fit: 'fill', kernel: 'nearest' })
            .toBuffer();
        overlays.push({ input: pixelated, left, top });
    }
    return sharp(inputBuf).composite(overlays).toBuffer();
}

/** Best-effort EXIF date + GPS presence, used only for the manifest report. */
function inspectExif(meta) {
    const buf = meta.exif;
    if (!buf) return { exifDate: null, hasGps: false };
    let exifDate = null;
    try {
        const text = buf.toString('latin1');
        const m = text.match(/\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/);
        if (m) exifDate = m[0].slice(0, 10).replace(/:/g, '-');
    } catch { /* ignore */ }
    const hasGps = buf.includes('GPS');
    return { exifDate, hasGps };
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    if (!args.src) {
        console.error('Missing --src <folder with raw photos>.');
        process.exit(1);
    }

    const srcDir = path.resolve(args.src);
    const outDir = path.resolve(args.out);
    const manifestPath = path.resolve(args.manifest);

    let files;
    try {
        files = (await fs.readdir(srcDir)).filter(f => SUPPORTED.test(f)).sort();
    } catch (err) {
        console.error(`Cannot read source folder: ${srcDir}\n${err.message}`);
        process.exit(1);
    }
    if (!files.length) {
        console.error(`No supported images found in ${srcDir}`);
        process.exit(1);
    }

    let masks = {};
    if (args.mask) {
        masks = JSON.parse(await fs.readFile(path.resolve(args.mask), 'utf8'));
    }

    if (!args.dry) await fs.mkdir(outDir, { recursive: true });

    const manifest = [];
    console.log(`\n${files.length} source photo(s) from ${srcDir}\n`);

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const seq = String(i + 1).padStart(3, '0');
        const base = `${args.prefix}-${seq}`;
        const srcPath = path.join(srcDir, file);

        let meta;
        try {
            meta = await sharp(srcPath).metadata();
        } catch (err) {
            console.warn(`skip ${file}: not a readable image (${err.message})`);
            continue;
        }

        const { exifDate, hasGps } = inspectExif(meta);

        // Auto-orient first; all masks and sizes derive from this orientation.
        let buf = await sharp(srcPath).rotate().toBuffer();
        const oriented = await sharp(buf).metadata();
        const info = { width: oriented.width, height: oriented.height };

        const regions = masks[file] || masks[base];
        if (regions) buf = await applyMasks(buf, info, regions);

        const entry = {
            sourceFile: file,
            base,
            seq: Number(seq),
            width: info.width,
            height: info.height,
            exifDate,
            exifHadGps: hasGps,
            masked: Boolean(regions),
            files: {},
        };

        for (const w of WIDTHS) {
            const outName = `${base}-${w}.webp`;
            const outPath = path.join(outDir, outName);
            const outBuf = await sharp(buf)
                .resize({ width: w, withoutEnlargement: true, fit: 'inside' })
                .webp({ quality: args.quality, effort: 4 })
                .toBuffer();
            const outMeta = await sharp(outBuf).metadata();
            entry.files[w] = { w: outMeta.width, h: outMeta.height, bytes: outBuf.length };

            if (!args.dry) await fs.writeFile(outPath, outBuf);
        }

        manifest.push(entry);

        const kb = Math.round(entry.files[960].bytes / 1024);
        const flags = [regions ? 'masked' : null, hasGps ? 'EXIF-GPS stripped' : null, exifDate ? `exif ${exifDate}` : null]
            .filter(Boolean).join(', ');
        console.log(`  ${file}  ->  ${base}  ${info.width}x${info.height}  (${kb} KB @960)  ${flags}`);
    }

    if (!args.dry) {
        await fs.mkdir(path.dirname(manifestPath), { recursive: true });
        await fs.writeFile(manifestPath, JSON.stringify({
            generatedAt: new Date().toISOString(),
            outputDir: args.out,
            count: manifest.length,
            items: manifest,
        }, null, 2) + '\n');
        console.log(`\nManifest: ${manifestPath}`);
    }

    const unmasked = manifest.filter(m => !m.masked).length;
    console.log(`\nDone. ${manifest.length} photo(s), 3 widths each.`);
    if (unmasked) {
        console.log(`⚠  ${unmasked} photo(s) have no mask entry — check them by eye before publishing:`);
        manifest.filter(m => !m.masked).forEach(m => console.log(`   - ${m.sourceFile} (as ${m.base})`));
    }
}

main().catch(err => {
    console.error(err);
    process.exit(1);
});
