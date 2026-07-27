const fs = require('fs');
const path = require('path');
// Use the project's sharp (or fall back to npx)
let sharp;
try { sharp = require('sharp'); } catch { sharp = require('F:/deomo/node_modules/sharp'); }

const srcDir = 'F:/oneDrive/work/详情图/pepmake';
const outDir = 'F:/oneDrive/work/详情图/pepmake/webp';

const files = fs.readdirSync(srcDir).filter(f => f.toLowerCase().endsWith('.png'));

(async () => {
    let ok = 0, fail = 0;
    for (const f of files) {
        const src = path.join(srcDir, f);
        const dest = path.join(outDir, f.replace(/\.png$/i, '.webp'));
        try {
            await sharp(src).webp({ quality: 90 }).toFile(dest);
            ok++;
        } catch (e) {
            console.error(`FAIL: ${f} — ${e.message}`);
            fail++;
        }
    }
    console.log(`Done: ${ok} converted, ${fail} failed`);
})();
