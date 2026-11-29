PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    main_code TEXT NOT NULL UNIQUE, -- E.g., 'SARAH20'
    name TEXT NOT NULL,
    role TEXT DEFAULT 'Representative',
    clicks_base INTEGER DEFAULT 0,  -- Seed base clicks for simulation migration
    social_platform TEXT,
    social_handle TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE partner_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    campaign_code TEXT NOT NULL UNIQUE, -- E.g., 'SARAH20-REDDIT'
    campaign_name TEXT,                  -- Optional description
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, customer_discount_rate REAL DEFAULT 0.10, partner_commission_rate REAL DEFAULT 0.10, validity_type TEXT DEFAULT 'permanent', valid_until DATETIME, usage_limit INTEGER, usage_count INTEGER DEFAULT 0,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE
);
CREATE TABLE products (
    id TEXT PRIMARY KEY,               -- E.g., 'bpc-157'
    name TEXT NOT NULL,
    abbreviation TEXT,                 -- E.g., 'BPC'
    description TEXT,
    category TEXT NOT NULL,            -- E.g., 'standard-powders'
    purity TEXT,                       -- E.g., '99.2%'
    purity_image TEXT,                 -- Verification COA report filename
    tag TEXT,                          -- E.g., 'Best Seller'
    is_powder BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE product_specs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL,
    specification TEXT NOT NULL,       -- E.g., '5mg', '10mg'
    price REAL NOT NULL,
    original_price REAL,
    unit_weight REAL DEFAULT 0.12,     -- Unit shipping weight in kg
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
);
CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,      -- E.g., 'PM-128945'
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    shipping_country TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    total_weight REAL NOT NULL,
    subtotal REAL NOT NULL,
    shipping_fee REAL NOT NULL,
    shipping_service TEXT,
    shipping_card_key TEXT,
    credit_offset REAL DEFAULT 0.0,         -- Applied commission credit offset
    final_total REAL NOT NULL,              -- Actual amount client paid via OxaPay
    pay_link TEXT,                          -- OxaPay hosted checkout link
    payment_id TEXT,                        -- OxaPay tracking ID
    payment_status TEXT DEFAULT 'Pending',  -- Pending, Paid, Failed, Completed
    referrer_code TEXT,                     -- The specific campaign_code used
    partner_id INTEGER,                     -- Master partner credited for this order
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, partner_commission_amount REAL DEFAULT 0.0, discount_amount REAL DEFAULT 0, partner_discount_rate REAL DEFAULT 0, partner_commission_rate REAL DEFAULT 0, self_referral_blocked INTEGER DEFAULT 0, customer_ip TEXT, session_id TEXT, order_status TEXT NOT NULL DEFAULT 'Pending', fulfillment_status TEXT NOT NULL DEFAULT 'Unfulfilled', checkout_attempt_id TEXT, payment_access_token_hash TEXT, payment_access_token_expires_at INTEGER, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, abandoned_at DATETIME, confirmed_at DATETIME,
    admin_notes TEXT, carrier TEXT, tracking_number TEXT,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE SET NULL,
    FOREIGN KEY(referrer_code) REFERENCES partner_codes(campaign_code) ON DELETE SET NULL
);
CREATE TABLE order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    spec_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    specification TEXT NOT NULL,
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL, product_id TEXT,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY(spec_id) REFERENCES product_specs(id) ON DELETE SET NULL
);
CREATE TABLE partner_deductions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    order_id TEXT NOT NULL,                  -- Links to orders.order_number
    amount REAL NOT NULL,
    method TEXT DEFAULT 'Commission Offset',
    status TEXT DEFAULT 'Applied',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE
);
CREATE TABLE traffic_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    campaign_code TEXT NOT NULL,
    visitor_ip TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE,
    FOREIGN KEY(campaign_code) REFERENCES partner_codes(campaign_code) ON DELETE CASCADE
);
CREATE TABLE shipping_rates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_code TEXT NOT NULL,               -- E.g. 'US', 'CA', 'GB', 'DE', 'AU', 'DEFAULT'
    country_name TEXT NOT NULL,               -- E.g. 'United States', 'Canada', 'Default Global'
    channel_name TEXT NOT NULL,               -- E.g. 'Air Express', 'Stealth Cold Chain Line', 'Standard Direct Mail'
    base_weight REAL NOT NULL DEFAULT 0.5,     -- 首重重量 (kg), 例如 0.5 kg
    base_price REAL NOT NULL DEFAULT 15.0,     -- 首重价格 ($), 例如 $15.00
    extra_weight_unit REAL NOT NULL DEFAULT 0.5,-- 续重单位 (kg), 例如 0.5 kg
    extra_price REAL NOT NULL DEFAULT 5.0,     -- 续重单价 ($), 例如 $5.00/0.5kg
    free_shipping_threshold REAL DEFAULT 300.0,-- 免邮费门槛 (折后小计达到该金额免邮)
    estimated_days TEXT DEFAULT '3-5 Days',    -- 预计时效
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE shipping_rate_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_key TEXT NOT NULL UNIQUE,
    country_code TEXT NOT NULL,
    country_name TEXT NOT NULL,
    carrier TEXT NOT NULL,
    service_name TEXT NOT NULL,
    zone_code TEXT,
    base_weight REAL NOT NULL DEFAULT 0.5,
    base_price_rmb REAL NOT NULL,
    extra_weight_unit REAL NOT NULL DEFAULT 0.5,
    extra_price_rmb REAL NOT NULL,
    max_weight_kg REAL,
    estimated_days TEXT,
    includes_duties INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    source_sheet TEXT,
    source_row INTEGER,
    source_ref TEXT,
    rate_version TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    content TEXT NOT NULL,                     -- Markdown format content
    category TEXT NOT NULL DEFAULT 'Peptide Science',
    author TEXT NOT NULL,
    author_role TEXT,
    published_at TEXT DEFAULT (DATE('now')),
    read_time TEXT DEFAULT '5 min read',
    tags TEXT,                                 -- Comma separated tags e.g. "Retatrutide, HPLC, Quality"
    cover_image TEXT,
    related_products TEXT,
    faq_json TEXT,
    is_published INTEGER DEFAULT 1,
    views_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE carts (
    session_id        TEXT PRIMARY KEY,
    items_json        TEXT NOT NULL DEFAULT '[]',
    version           INTEGER NOT NULL DEFAULT 1,
    linked_partner_id INTEGER,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP, mutation_id TEXT,
    FOREIGN KEY (linked_partner_id) REFERENCES partners(id) ON DELETE SET NULL
);
CREATE TABLE abandoned_checkouts (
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
CREATE TABLE cart_aliases (
    email       TEXT NOT NULL,
    session_id  TEXT NOT NULL,
    verified    INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (email, session_id)
);
CREATE TABLE cart_items (
    cart_session_id TEXT NOT NULL,
    spec_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cart_session_id, spec_id),
    FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE,
    FOREIGN KEY (spec_id) REFERENCES product_specs(id) ON DELETE CASCADE
);
CREATE TABLE payment_attempts (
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
CREATE TABLE payment_webhook_events (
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
CREATE TABLE order_cart_merges (
    order_id INTEGER NOT NULL,
    cart_session_id TEXT NOT NULL,
    merged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id, cart_session_id),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE
);
DELETE FROM sqlite_sequence;
CREATE INDEX idx_partners_code ON partners(main_code);
CREATE INDEX idx_partner_codes_ref ON partner_codes(campaign_code);
CREATE INDEX idx_partner_codes_owner ON partner_codes(partner_id);
CREATE INDEX idx_product_specs_pid ON product_specs(product_id);
CREATE INDEX idx_orders_num ON orders(order_number);
CREATE INDEX idx_orders_partner ON orders(partner_id);
CREATE INDEX idx_orders_ref ON orders(referrer_code);
CREATE INDEX idx_items_order ON order_items(order_id);
CREATE INDEX idx_items_spec ON order_items(spec_id);
CREATE INDEX idx_deductions_partner ON partner_deductions(partner_id);
CREATE INDEX idx_clicks_partner ON traffic_clicks(partner_id);
CREATE INDEX idx_clicks_code ON traffic_clicks(campaign_code);
CREATE INDEX idx_partners_email ON partners(email);
CREATE INDEX idx_orders_status ON orders(payment_status);
CREATE INDEX idx_shipping_rates_cc ON shipping_rates(country_code);
CREATE INDEX idx_shipping_rate_cards_country ON shipping_rate_cards(country_code, is_active);
CREATE INDEX idx_articles_slug ON articles(slug);
CREATE INDEX idx_articles_cat ON articles(category);
CREATE INDEX idx_carts_partner ON carts(linked_partner_id);
CREATE INDEX idx_abandoned_status ON abandoned_checkouts(status);
CREATE INDEX idx_abandoned_token ON abandoned_checkouts(recovery_token);
CREATE INDEX idx_abandoned_expires ON abandoned_checkouts(expires_at);
CREATE UNIQUE INDEX idx_orders_active_cart
    ON orders(session_id) WHERE session_id IS NOT NULL AND order_status = 'Pending';
CREATE UNIQUE INDEX idx_orders_checkout_attempt
    ON orders(checkout_attempt_id) WHERE checkout_attempt_id IS NOT NULL;
CREATE UNIQUE INDEX idx_partner_deductions_order
    ON partner_deductions(partner_id, order_id);
CREATE INDEX idx_cart_items_cart ON cart_items(cart_session_id);
CREATE INDEX idx_orders_order_status ON orders(order_status);
CREATE INDEX idx_orders_fulfillment_status ON orders(fulfillment_status);
CREATE INDEX idx_payment_attempts_order ON payment_attempts(order_id);
CREATE INDEX idx_payment_attempts_status ON payment_attempts(status);
CREATE INDEX idx_webhook_events_order ON payment_webhook_events(order_number);

CREATE TABLE custom_inquiries (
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

CREATE TABLE contact_messages (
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

CREATE TABLE partner_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);
CREATE INDEX idx_partner_sessions_token ON partner_sessions(token);

-- 18. 区域合作伙伴展示表 (Regional Partners Display)
CREATE TABLE IF NOT EXISTS regional_partners (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    title TEXT NOT NULL,
    code TEXT NOT NULL,
    country TEXT NOT NULL,
    region TEXT NOT NULL,
    avatar TEXT,
    description TEXT,
    caps_json TEXT DEFAULT '[]',
    email TEXT,
    linkedin TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT 1,
    record_type TEXT NOT NULL DEFAULT 'partner' CHECK (record_type IN ('partner', 'customer')),
    show_on_map INTEGER NOT NULL DEFAULT 1 CHECK (show_on_map IN (0, 1)),
    feedback_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_regional_partners_sort ON regional_partners(sort_order, is_active);
