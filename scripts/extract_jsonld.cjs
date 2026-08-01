const { chromium } = require('playwright');

const URLS = [
  'https://pepmake.com/',
  'https://pepmake.com/products',
  'https://pepmake.com/product/tirzepatide/',
  'https://pepmake.com/product/bpc-157/',
  'https://pepmake.com/blog/',
  'https://pepmake.com/blog/retatrutide-triple-agonist-guide/',
  'https://pepmake.com/faq/',
  'https://pepmake.com/contact/',
  'https://pepmake.com/quality/',
];

async function extract(url) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  try {
    console.log(`\n========== ${url} ==========`);
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);

    const title = await page.title();
    console.log(`Title: ${title}`);

    // Extract all JSON-LD blocks
    const jsonLdBlocks = await page.evaluate(() => {
      const scripts = document.querySelectorAll('script[type="application/ld+json"]');
      const blocks = [];
      scripts.forEach((s, i) => {
        try {
          blocks.push(JSON.parse(s.textContent));
          console.log(`  [Block ${i}]: type(s) =`, JSON.parse(s.textContent)['@type'] || '(no @type)');
        } catch (e) {
          blocks.push({ parseError: e.message, text: s.textContent.substring(0, 200) });
        }
      });
      return blocks;
    });

    console.log(`Found ${jsonLdBlocks.length} JSON-LD block(s)`);
    for (let i = 0; i < jsonLdBlocks.length; i++) {
      console.log(`--- Block ${i + 1} ---`);
      console.log(JSON.stringify(jsonLdBlocks[i], null, 2));
    }

    // Also extract microdata
    const microdata = await page.evaluate(() => {
      const items = document.querySelectorAll('[itemscope]');
      const results = [];
      items.forEach((el, idx) => {
        const itemtype = el.getAttribute('itemtype') || '(none)';
        const props = {};
        el.querySelectorAll('[itemprop]').forEach(prop => {
          const name = prop.getAttribute('itemprop');
          const val = prop.getAttribute('content') || prop.textContent.trim();
          if (!props[name]) props[name] = val;
        });
        results.push({ itemtype, itemprops: props });
      });
      return results;
    });
    if (microdata.length > 0) {
      console.log(`\nMicrodata items: ${microdata.length}`);
      microdata.forEach((m, i) => console.log(`  [${i}]`, JSON.stringify(m)));
    }

    // Check for canonical
    const canonical = await page.evaluate(() => {
      const el = document.querySelector('link[rel="canonical"]');
      return el ? el.getAttribute('href') : null;
    });
    console.log(`Canonical: ${canonical}`);

  } catch (err) {
    console.error(`ERROR on ${url}: ${err.message}`);
  } finally {
    await browser.close();
  }
}

(async () => {
  for (const url of URLS) {
    await extract(url);
  }
  console.log('\nDONE');
})();
