-- Correct the catalog row in place so carts retain the same spec ID.
UPDATE product_specs
SET specification = '15mg/vial x 10 vials',
    specification_normalized = CASE
        WHEN specification_normalized LIKE 'tsm|%' THEN 'tsm|15mg/vialx10vials'
        ELSE '15mg/vialx10vials'
    END
WHERE product_id = 'TSM'
  AND specification = '15mg/vial x 11 vials'
  AND NOT EXISTS (
      SELECT 1 FROM product_specs
      WHERE product_id = 'TSM' AND specification = '15mg/vial x 10 vials'
  );
