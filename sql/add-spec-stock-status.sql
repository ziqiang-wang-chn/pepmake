-- Adds a real stock signal to product specs.
-- Run this BEFORE deploying the code that reads it (the /api/products query
-- now selects the column explicitly).
--
-- Apply:
--   npx wrangler d1 execute <DB_NAME> --remote --file=sql/add-spec-stock-status.sql
--
-- Values: 'in_stock' (default) | 'out_of_stock'
-- Mark a sold-out pack:
--   UPDATE product_specs SET stock_status = 'out_of_stock' WHERE id = <spec_id>;

ALTER TABLE product_specs ADD COLUMN stock_status TEXT NOT NULL DEFAULT 'in_stock';
