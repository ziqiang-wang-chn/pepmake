import assert from 'node:assert/strict';
import { catalogProducts, catalogById, catalogIdBySku } from '../src/data/catalogProducts.js';
import { productPhotoSources, getProductDetails, parseSpec } from '../src/data/productDetails.js';
import { cleanProductName, slugifyProductName } from '../functions/_utils/product-slug.js';
import categories from '../content/category-meta.json' with { type: 'json' };

assert.equal(catalogProducts.length, 100);
assert.equal(catalogById.size, catalogProducts.length);
assert.equal(catalogIdBySku.size, 213);
const slugs = new Set();
let variants = 0;
for (const [id, record] of catalogById) {
    const slug = slugifyProductName(cleanProductName(record.name));
    assert.ok(slug && !slugs.has(slug), `Duplicate or invalid route: ${record.name}`);
    slugs.add(slug);
    assert.ok(categories.en[record.categorySlug], `Unknown category: ${record.categorySlug}`);
    assert.equal(getProductDetails(id).description, record.description);
    const labels = new Set();
    for (const variant of record.basicInfo.variants) {
        variants += 1;
        assert.ok(!labels.has(variant.label), `Duplicate spec label: ${id} ${variant.label}`);
        labels.add(variant.label);
        assert.match(variant.catalogCode, /^[A-Z0-9.-]+$/i);
        assert.equal(variant.currency, 'USD');
        assert.match(variant.price, /^\$\d+(?:\.\d{1,2})?$/);
        const price = Number(variant.price.slice(1));
        assert.ok(price > 0 && variant.weightKg > 0 && variant.vialsPerPack > 0);
        const spec = { ...variant, qty: variant.label, price };
        assert.equal(parseSpec(spec).vials, variant.vialsPerPack);
        assert.equal(productPhotoSources({ id }, spec).full, `/r2/product/${variant.catalogCode}.webp`);
    }
}
assert.equal(variants, catalogIdBySku.size);
console.log(`Validated ${catalogById.size} products and ${variants} USD variants.`);
