-- D1 cart and payment hardening migration.
-- Apply once with Wrangler migrations/execute after taking a D1 backup.

ALTER TABLE carts ADD COLUMN mutation_id TEXT;

CREATE TABLE IF NOT EXISTS cart_items (
    cart_session_id TEXT NOT NULL,
    spec_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cart_session_id, spec_id),
    FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE,
    FOREIGN KEY (spec_id) REFERENCES product_specs(id) ON DELETE CASCADE
);

ALTER TABLE orders ADD COLUMN order_status TEXT NOT NULL DEFAULT 'Pending';
ALTER TABLE orders ADD COLUMN fulfillment_status TEXT NOT NULL DEFAULT 'Unfulfilled';
ALTER TABLE orders ADD COLUMN checkout_attempt_id TEXT;
ALTER TABLE orders ADD COLUMN payment_access_token_hash TEXT;
ALTER TABLE orders ADD COLUMN updated_at DATETIME;
ALTER TABLE orders ADD COLUMN abandoned_at DATETIME;
ALTER TABLE orders ADD COLUMN confirmed_at DATETIME;

UPDATE orders
SET order_status = CASE
        WHEN payment_status IN ('Paid', 'Completed', 'Shipped') THEN 'Confirmed'
        WHEN payment_status IN ('Declined') THEN 'Abandoned'
        ELSE 'Pending'
    END,
    fulfillment_status = CASE
        WHEN payment_status = 'Shipped' THEN 'Shipped'
        ELSE 'Unfulfilled'
    END,
    payment_status = CASE
        WHEN payment_status = 'Shipped' THEN 'Paid'
        ELSE payment_status
    END,
    updated_at = COALESCE(updated_at, created_at, datetime('now'));

CREATE TABLE IF NOT EXISTS app_schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Preserve the newest active order if legacy data has duplicates for a cart.
UPDATE orders
SET order_status = 'Abandoned',
    abandoned_at = COALESCE(abandoned_at, datetime('now'))
WHERE id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY created_at DESC, id DESC) AS row_num
        FROM orders
        WHERE session_id IS NOT NULL AND order_status = 'Pending'
    ) WHERE row_num > 1
);

DELETE FROM partner_deductions
WHERE id NOT IN (
    SELECT MIN(id) FROM partner_deductions GROUP BY partner_id, order_id
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_active_cart
    ON orders(session_id) WHERE session_id IS NOT NULL AND order_status = 'Pending';
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_checkout_attempt
    ON orders(checkout_attempt_id) WHERE checkout_attempt_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_deductions_order
    ON partner_deductions(partner_id, order_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_session_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment_status ON orders(fulfillment_status);

CREATE TABLE IF NOT EXISTS payment_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    provider TEXT NOT NULL DEFAULT 'OxaPay',
    track_id TEXT UNIQUE,
    amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'Pending',
    pay_link TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_order ON payment_attempts(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_status ON payment_attempts(status);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL DEFAULT 'OxaPay',
    event_key TEXT NOT NULL UNIQUE,
    order_number TEXT NOT NULL,
    track_id TEXT,
    status TEXT NOT NULL,
    amount_cents INTEGER,
    currency TEXT,
    payload_hash TEXT NOT NULL,
    processed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON payment_webhook_events(order_number);

CREATE TABLE IF NOT EXISTS order_cart_merges (
    order_id INTEGER NOT NULL,
    cart_session_id TEXT NOT NULL,
    merged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id, cart_session_id),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS custom_inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inquiry_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    specifications TEXT,
    file_name TEXT,
    file_key TEXT,
    file_url TEXT,
    file_size INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    channel TEXT DEFAULT 'email',
    handle TEXT,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'unread'
);

ALTER TABLE partners ADD COLUMN social_platform TEXT;
ALTER TABLE partners ADD COLUMN social_handle TEXT;
ALTER TABLE orders ADD COLUMN admin_notes TEXT;
ALTER TABLE orders ADD COLUMN carrier TEXT;
ALTER TABLE orders ADD COLUMN tracking_number TEXT;

CREATE TABLE IF NOT EXISTS partner_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_partner_sessions_token ON partner_sessions(token);

INSERT OR REPLACE INTO app_schema_migrations (version, applied_at)
VALUES ('payment-cart-v2', datetime('now'));
