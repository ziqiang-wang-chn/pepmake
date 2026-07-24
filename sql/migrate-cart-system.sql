-- Cart System Migration — Cart persistence + abandoned checkout recovery
-- Run: npx wrangler d1 execute pepmake-db --remote --file=sql/migrate-cart-system.sql

-- Table 1: Persistent shopping carts
CREATE TABLE IF NOT EXISTS carts (
    session_id        TEXT PRIMARY KEY,
    items_json        TEXT NOT NULL DEFAULT '[]',
    version           INTEGER NOT NULL DEFAULT 1,
    linked_partner_id INTEGER,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (linked_partner_id) REFERENCES partners(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_carts_partner ON carts(linked_partner_id);

-- Table 2: Abandoned checkout tracking
CREATE TABLE IF NOT EXISTS abandoned_checkouts (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    cart_session_id     TEXT NOT NULL,
    email               TEXT NOT NULL,
    customer_name       TEXT,
    country_code        TEXT,
    promo_code          TEXT,
    recovery_token      TEXT UNIQUE NOT NULL,
    recovery_sent_at    DATETIME,
    recovery_tier       TEXT DEFAULT 'gentle',
    recovery_clicked_at DATETIME,
    email_hash          TEXT NOT NULL,
    expires_at          DATETIME NOT NULL,
    merge_resolved      INTEGER DEFAULT 0,
    status              TEXT DEFAULT 'pending',
    order_number        TEXT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_abandoned_status ON abandoned_checkouts(status);
CREATE INDEX IF NOT EXISTS idx_abandoned_token ON abandoned_checkouts(recovery_token);
CREATE INDEX IF NOT EXISTS idx_abandoned_expires ON abandoned_checkouts(expires_at);

-- Table 3: Email-to-cart lookup (dual-key recovery)
CREATE TABLE IF NOT EXISTS cart_aliases (
    email       TEXT NOT NULL,
    session_id  TEXT NOT NULL,
    verified    INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (email, session_id)
);
