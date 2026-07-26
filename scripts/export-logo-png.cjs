const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const logos = [
  { input: 'logo.svg', output: 'logo.png', size: 512 },
  { input: 'logo.svg', output: 'logo-192.png', size: 192 },
  { input: 'logo.svg', output: 'logo-512.png', size: 512 },
  { input: 'logo-wordmark.svg', output: 'logo-wordmark.png', size: 1200 },
  { input: 'favicon.svg', output: 'favicon-48.png', size: 48 },
];

(async () => {
  const browser = await chromium.launch();

  for (const logo of logos) {
    const svgPath = path.join(PUBLIC_DIR, logo.input);
    if (!fs.existsSync(svgPath)) {
      console.log(`SKIP: ${logo.input} not found`);
      continue;
    }

    const svgContent = fs.readFileSync(svgPath, 'utf-8');
    const size = logo.size;

    const page = await browser.newPage();
    await page.setViewportSize({ width: size, height: size, deviceScaleFactor: 2 });

    // Embed SVG directly to avoid CORS
    const html = `<!DOCTYPE html>
<html><head><style>body{margin:0;padding:0;width:${size}px;height:${size}px;overflow:hidden;background:transparent;}</style></head>
<body>${svgContent}</body></html>`;

    await page.setContent(html, { waitUntil: 'networkidle' });

    const outputPath = path.join(PUBLIC_DIR, logo.output);
    await page.screenshot({ path: outputPath, type: 'png', omitBackground: false });
    console.log(`OK  ${logo.output} (${size}x${size})`);

    await page.close();
  }

  await browser.close();
  console.log('\nDone! All PNGs exported.');
})();
