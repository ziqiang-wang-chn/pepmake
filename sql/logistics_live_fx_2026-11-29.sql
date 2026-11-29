-- Live FX cache for shipping quotes and the selected carrier service on orders.
-- Apply once to the existing pepmake-db D1 database.
CREATE TABLE IF NOT EXISTS fx_rates (
    pair TEXT PRIMARY KEY,
    rate REAL NOT NULL,
    source TEXT,
    provider_time INTEGER,
    fetched_at INTEGER NOT NULL
);

ALTER TABLE orders ADD COLUMN shipping_service TEXT;
ALTER TABLE orders ADD COLUMN shipping_card_key TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_shipping_card_key ON orders(shipping_card_key);
