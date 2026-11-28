-- Fix: Epitalon (ET) 100mg pack was priced BELOW the 50mg pack.
-- Before: 10mg = 44 USD, 50mg = 140 USD, 100mg = 89 USD (cost_rmb 350 < 550 as well),
-- which made the 100mg kit cheaper than half its size — a visible pricing error on
-- https://pepmake.com/products/epithalon and in the Product/Offer JSON-LD.
-- After: 100mg = 259 USD (cost_rmb 1100), ~1.85x the 50mg pack at 2x the material,
-- in line with the per-mg ladder used by comparable products.
--
-- Run against the production D1 database once, then re-check the live price and the
-- Product JSON-LD offers for the Epitalon page.
UPDATE product_specs
SET price = 259,
    cost_rmb = 1100
WHERE product_id = 'ET'
  AND specification = '100mg/vial x 10 vials';
