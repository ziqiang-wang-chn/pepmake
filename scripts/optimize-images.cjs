/**
 * Optimize site images: download originals from the live site, resize/compress
 * to display-appropriate WebP sizes, and write the results to dist/optimized/.
 *
 * Usage:
 *   node scripts/optimize-images.cjs
 *
 * Then upload dist/optimized/r2/** to R2 (including the -192/-384 product image
 * variants) and copy static images over public/. If a product image changed,
 * purge the Cloudflare cache for /r2/product/* (or bump the API ?v= version).
 */
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const OUT = path.join('dist', 'optimized');
const BASE = 'https://pepmake.com';

const targets = {
    // [remotePath, localOutPath, maxWidth, quality]
    r2: [],
    static: [
        ['/images/hero_pepmake_lab_kit.webp', 'public/images/hero_pepmake_lab_kit.webp', 900, 82],
        ['/product/bpc-157.webp', 'public/product/bpc-157.webp', 480, 80],
        ['/product/rt20.webp', 'public/product/rt20.webp', 480, 80],
        ['/product/sm5.webp', 'public/product/sm5.webp', 480, 80],
    ],
};

async function download(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return Buffer.from(await res.arrayBuffer());
}

async function main() {
    // Fetch product list to build R2 product image targets
    const products = await (await fetch(`${BASE}/api/products`)).json();

    let before = 0, after = 0, count = 0;

    // Product images: download each original once, emit 192/384/512 WebP variants.
    // Cards render ~180-220px wide, so the -192/-384 variants feed the card srcset
    // and the 512 baseline stays for larger displays (product detail pages).
    const productWidths = [192, 384, 512];
    for (const p of products.products || []) {
        const remote = `/r2/product/${p.id}.webp`;
        try {
            const raw = await download(BASE + remote);
            before += raw.length;
            for (const w of productWidths) {
                const out = path.join(OUT, 'r2', 'product', w === 512 ? `${p.id}.webp` : `${p.id}-${w}.webp`);
                const info = await sharp(raw)
                    .resize({ width: w, withoutEnlargement: true })
                    .webp({ quality: 80 })
                    .toFile(out);
                after += info.size;
                count++;
            }
            console.log('[OK]', remote, '-> 3 variants');
        } catch (e) {
            console.error('[FAIL]', remote, e.message);
        }
    }

    for (const i of [2, 3, 4]) {
        targets.r2.push([`/r2/chejian/chejian-${i}.webp`, path.join(OUT, 'r2', 'chejian', `chejian-${i}.webp`), 900, 82]);
    }
    for (const t of targets.r2) {
        const [url, out] = t;
        try {
            const raw = await download(BASE + url);
            before += raw.length;
            const info = await sharp(raw)
                .resize({ width: t[2], withoutEnlargement: true })
                .webp({ quality: t[3] })
                .toFile(out);
            after += info.size;
            count++;
        } catch (e) {
            console.error('[FAIL]', url, e.message);
        }
    }
    console.log(`R2 images: ${count} optimized, ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB`);

    for (const [url, out, w, q] of targets.static) {
        try {
            const raw = await download(BASE + url);
            const info = await sharp(raw).resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toFile(out);
            console.log('static', url, `${(raw.length / 1024).toFixed(0)}KB -> ${(info.size / 1024).toFixed(0)}KB`);
        } catch (e) {
            console.error('[FAIL] static', url, e.message);
        }
    }
}

main().catch(err => { console.error(err); process.exit(1); });
