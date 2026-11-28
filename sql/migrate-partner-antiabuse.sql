-- Anti-abuse columns for partner referrals and store credit.
-- Apply to the test database first, then production:
--   wrangler d1 execute <DB> --local --file=sql/migrate-partner-antiabuse.sql
--   wrangler d1 execute <DB> --remote --file=sql/migrate-partner-antiabuse.sql
-- ALTER TABLE has no IF NOT EXISTS in SQLite: running this twice fails on the
-- first statement, which is safe (the columns already exist).

-- Discount actually granted (customer list price - discounted subtotal).
ALTER TABLE orders ADD COLUMN discount_amount REAL DEFAULT 0;

-- Rate snapshot, so the partner dashboard can show the rate without guessing it
-- from commission/subtotal, and so changing a code later does not rewrite history.
ALTER TABLE orders ADD COLUMN partner_discount_rate REAL DEFAULT 0;
ALTER TABLE orders ADD COLUMN partner_commission_rate REAL DEFAULT 0;

-- 1 when the referral was suppressed (self-referral or repeat identity).
ALTER TABLE orders ADD COLUMN self_referral_blocked INTEGER DEFAULT 0;

-- Request IP, kept for abuse review only; not used to price the order.
ALTER TABLE orders ADD COLUMN customer_ip TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_partner_identity
    ON orders(partner_id, customer_email);

CREATE INDEX IF NOT EXISTS idx_orders_referrer_code
    ON orders(referrer_code);
