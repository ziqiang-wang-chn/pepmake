import assert from 'node:assert/strict';
import { catalogById } from '../src/data/catalogProducts.js';
import './validate-import-catalog.mjs';

const quote = value => value == null ? 'NULL' : `'${String(value).replace(/'/g, "''")}'`;
const table = (name, columns, values) =>
    `INSERT INTO ${name} (${columns}) VALUES (${values.map(quote).join(', ')});`;

const output = process.argv[2];
assert.ok(output, 'Pass an output path for the SQL file.');
const statements = [
    'DELETE FROM order_items;',
    'DELETE FROM orders;',
    'DELETE FROM cart_items;',
    "UPDATE carts SET items_json = '[]', version = version + 1, mutation_id = NULL;",
    'DELETE FROM product_specs;',
    'DELETE FROM products;',
];
for (const [id, record] of catalogById) {
    const variants = record.basicInfo.variants;
    statements.push(table('products', 'id,name,abbreviation,description,category,is_powder', [
        id, record.name, record.basicInfo.catalogCode, record.description, record.categorySlug,
        variants.every(variant => variant.form === 'powder') ? 1 : 0,
    ]));
    for (const variant of variants) {
        statements.push(table('product_specs',
            'product_id,specification,price,unit_weight,specification_normalized,stock_status', [
                id, variant.label, Number(variant.price.slice(1)), variant.weightKg,
                variant.label.toLowerCase().replaceAll(' ', ''), 'in_stock',
            ]));
    }
}
const { writeFileSync } = await import('node:fs');
writeFileSync(output, statements.join('\n') + '\n', { flag: 'wx' });
