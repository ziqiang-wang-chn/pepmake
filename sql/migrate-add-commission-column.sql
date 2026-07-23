-- Fix: Add missing partner_commission_amount column to orders table
-- Run against production D1 database:
--   npx wrangler d1 execute pepmake-db --file=sql/migrate-add-commission-column.sql
--
-- This column exists in schema.sql but the production table was created before it was added.
-- D1/CREATE TABLE IF NOT EXISTS does not alter existing tables.

ALTER TABLE orders ADD COLUMN partner_commission_amount REAL DEFAULT 0.0;

-- Verify the column was added
SELECT sql FROM sqlite_master WHERE type='table' AND name='orders';
