const fs = require('fs');
const sharp = require('sharp');
const svg = fs.readFileSync('public/favicon.svg', 'utf8');
(async () => {
  const sizes = [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png'], [32, 'favicon-32.png']];
  for (const [size, name] of sizes) {
    await sharp(Buffer.from(svg)).resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile('public/' + name);
    console.log('wrote public/' + name);
  }
})();
