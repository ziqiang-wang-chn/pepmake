import records from '../../content/catalog-products.json' with { type: 'json' };

export const catalogProducts = records;
export const catalogProductId = record => `catalog-${record.basicInfo.catalogCode}`;
export const catalogById = new Map(records.map(record => [catalogProductId(record), record]));
export const catalogIdBySku = new Map(records.flatMap(record =>
    record.basicInfo.variants.map(variant => [variant.catalogCode, catalogProductId(record)])
));
