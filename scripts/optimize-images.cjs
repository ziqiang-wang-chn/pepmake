/**
 * Optimize site images: download originals from the live site, resize/compress
 * to display-appropriate WebP sizes, and write the results to dist/optimized/.
 *
 * Usage:
 *   node scripts/optimize-images.cjs
 *
 * Then upload dist/optimized/r2/** to R2 and copy static images over public/.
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

async function download(url, dest) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
    return buf;
}

async function main() {
    // Fetch product list to build R2 product image targets
    const products = await (await fetch(`${BASE}/api/products`)).json();
    for (const p of products.products || []) {
        targets.r2.push([`/r2/product/${p.id}.webp`, path.join(OUT, 'r2', 'product', `${p.id}.webp`), 512, 80]);
    }
    for (const i of [2, 3, 4]) {
        targets.r2.push([`/r2/chejian/chejian-${i}.webp`, path.join(OUT, 'r2', 'chejian', `chejian-${i}.webp`), 900, 82]);
    }

    let before = 0, after = 0, count = 0;
    for (const t of targets.r2) {
        const [url, out] = t;
        try {
            const raw = await download(BASE + url, out + '.orig');
            before += raw.length;
            const info = await sharp(out + '.orig')
                .resize({ width: t[2], withoutEnlargement: true })
                .webp({ quality: t[3] })
                .toFile(out);
            after += info.size;
            count++;
            fs.unlinkSync(out + '.orig');
        } catch (e) {
            console.error('[FAIL]', url, e.message);
        }
    }
    console.log(`R2 images: ${count} optimized, ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB`);

    for (const [url, out, w, q] of targets.static) {
        try {
            const raw = await download(BASE + url, out + '.orig');
            const info = await sharp(out + '.orig').resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toFile(out);
            console.log('static', url, `${(raw.length / 1024).toFixed(0)}KB -> ${(info.size / 1024).toFixed(0)}KB`);
            fs.unlinkSync(out + '.orig');
        } catch (e) {
            console.error('[FAIL] static', url, e.message);
        }
    }
}

main().catch(err => { console.error(err); process.exit(1); });
