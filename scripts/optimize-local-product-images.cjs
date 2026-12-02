const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const widths = [192, 384, 512];
const sourceExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);

async function main() {
    const directory = process.cwd();
    const entries = await fs.readdir(directory, { withFileTypes: true });
    let sources = 0;

    for (const entry of entries) {
        const { name, ext } = path.parse(entry.name);
        if (!entry.isFile() || !sourceExtensions.has(ext.toLowerCase())) continue;
        if (ext.toLowerCase() === '.webp' && /-(192|384|512)$/.test(name)) continue;
        sources += 1;

        const input = path.join(directory, entry.name);
        try {
            for (const width of widths) {
                const outputName = `${name}-${width}.webp`;
                const image = await sharp(input)
                    .rotate()
                    .resize({ width, withoutEnlargement: true })
                    .webp({ quality: 80 })
                    .toBuffer();
                try {
                    await fs.writeFile(path.join(directory, outputName), image, { flag: 'wx' });
                    console.log(`Created ${outputName}`);
                } catch (error) {
                    if (error.code !== 'EEXIST') throw error;
                    console.log(`Skipped existing ${outputName}`);
                }
            }
        } catch (error) {
            console.error(`Failed to process ${entry.name}: ${error.message}`);
            process.exitCode = 1;
        }
    }

    if (sources === 0) console.log(`No source images found in ${directory}`);
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
