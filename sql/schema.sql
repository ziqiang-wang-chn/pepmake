-- PEPMAKE - Database Schema (Cloudflare D1 / SQLite)
-- Synced from Cloudflare D1 (pepmake-db)

-- 1. 合伙人主表 (Partners)
CREATE TABLE IF NOT EXISTS partners (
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

-- 2. 推广渠道子码表 (Partner Campaign Codes)
CREATE TABLE IF NOT EXISTS partner_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    campaign_code TEXT NOT NULL UNIQUE, -- E.g., 'SARAH20-REDDIT'
    campaign_name TEXT,                  -- Optional description
    customer_discount_rate REAL DEFAULT 0.10,
    partner_commission_rate REAL DEFAULT 0.10,
    validity_type TEXT DEFAULT 'permanent',
    valid_until DATETIME,
    usage_limit INTEGER,
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- 3. 产品主表 (Products)
CREATE TABLE IF NOT EXISTS products (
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

-- 4. 产品规格及定价表 (Product Specifications & Prices)
CREATE TABLE IF NOT EXISTS product_specs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL,
    specification TEXT NOT NULL,       -- E.g., '5mg', '10mg'
    price REAL NOT NULL,
    original_price REAL,
    unit_weight REAL DEFAULT 0.12,     -- Unit shipping weight in kg
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 4b. COA certificate records (D1-backed quality documentation)
CREATE TABLE IF NOT EXISTS coa_records (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL DEFAULT 'image',
    product_id TEXT,
    spec_sku TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    product_name TEXT NOT NULL,
    abbreviation TEXT,
    category TEXT,
    coa_code TEXT NOT NULL,
    strength TEXT,
    batch TEXT,
    purity_note TEXT,
    purity TEXT,
    net_content TEXT,
    reported TEXT,
    verified INTEGER NOT NULL DEFAULT 1,
    catalog_linked INTEGER NOT NULL DEFAULT 0,
    report_type TEXT NOT NULL DEFAULT 'factory_coa',
    lab TEXT,
    lab_report_id TEXT,
    lab_result TEXT,
    claim_evidence INTEGER NOT NULL DEFAULT 1,
    review_reason TEXT,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 5. 订单主表 (Orders)
CREATE TABLE IF NOT EXISTS orders (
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
    credit_offset REAL DEFAULT 0.0,         -- Applied commission credit offset
    final_total REAL NOT NULL,              -- Actual amount client paid via OxaPay
    pay_link TEXT,                          -- OxaPay hosted checkout link
    payment_id TEXT,                        -- OxaPay tracking ID
    payment_status TEXT DEFAULT 'Pending',  -- Pending, Paid, Failed, Completed
    referrer_code TEXT,                     -- The specific campaign_code used
    partner_id INTEGER,                     -- Master partner credited for this order
    partner_commission_amount REAL DEFAULT 0.0,
    discount_amount REAL DEFAULT 0,          -- Discount actually granted on subtotal
    partner_discount_rate REAL DEFAULT 0,    -- Rate snapshot at order time
    partner_commission_rate REAL DEFAULT 0,  -- Rate snapshot at order time
    self_referral_blocked INTEGER DEFAULT 0, -- 1 when the referral was suppressed
    customer_ip TEXT,                        -- Abuse review only, never used for pricing
    session_id TEXT,
    order_status TEXT NOT NULL DEFAULT 'Pending',
    fulfillment_status TEXT NOT NULL DEFAULT 'Unfulfilled',
    checkout_attempt_id TEXT,
    payment_access_token_hash TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    abandoned_at DATETIME,
    confirmed_at DATETIME,
    admin_notes TEXT,
    carrier TEXT,
    tracking_number TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE SET NULL,
    FOREIGN KEY(referrer_code) REFERENCES partner_codes(campaign_code) ON DELETE SET NULL
);

-- 6. 订单明细表 (Order Items)
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    spec_id INTEGER,
    product_name TEXT NOT NULL,
    specification TEXT NOT NULL,
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    product_id TEXT,
    FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY(spec_id) REFERENCES product_specs(id) ON DELETE SET NULL
);

-- 7. 佣金抵扣记录表 (Partner Deductions)
CREATE TABLE IF NOT EXISTS partner_deductions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    order_id TEXT NOT NULL,                  -- Links to orders.order_number
    amount REAL NOT NULL,
    method TEXT DEFAULT 'Commission Offset',
    status TEXT DEFAULT 'Applied',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- 8. 链接点击流量日志表 (Traffic Clicks)
CREATE TABLE IF NOT EXISTS traffic_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    campaign_code TEXT NOT NULL,
    visitor_ip TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(partner_id) REFERENCES partners(id) ON DELETE CASCADE,
    FOREIGN KEY(campaign_code) REFERENCES partner_codes(campaign_code) ON DELETE CASCADE
);

-- 9. 各国物流渠道及资费表 (Shipping Rates)
CREATE TABLE IF NOT EXISTS shipping_rates (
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

-- 9b. 物流渠道报价卡 (rate cards imported from carrier workbooks)
CREATE TABLE IF NOT EXISTS shipping_rate_cards (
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

-- 10. 文章与研究指南表 (Articles CMS Table)
CREATE TABLE IF NOT EXISTS articles (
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
    editor_updated_at TEXT,
    cover_alt TEXT,
    search_description TEXT,
    seo_title TEXT,
    indexable INTEGER NOT NULL DEFAULT 1,
    seo_keywords TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 11. 购物车状态表 (Carts)
CREATE TABLE IF NOT EXISTS carts (
    session_id        TEXT PRIMARY KEY,
    items_json        TEXT NOT NULL DEFAULT '[]',
    version           INTEGER NOT NULL DEFAULT 1,
    linked_partner_id INTEGER,
    mutation_id       TEXT,
    created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (linked_partner_id) REFERENCES partners(id) ON DELETE SET NULL
);

-- 12. 弃购挽回追踪表 (Abandoned Checkouts)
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

-- 13. 购物车邮箱关联表 (Cart Aliases)
CREATE TABLE IF NOT EXISTS cart_aliases (
    email       TEXT NOT NULL,
    session_id  TEXT NOT NULL,
    verified    INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (email, session_id)
);

-- 14. 购物车单项明细表 (Cart Items)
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

-- 15. 支付尝试记录表 (Payment Attempts)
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

-- 16. 支付回调事件幂等表 (Payment Webhook Events)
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

-- 17. 订单与购物车合并映射表 (Order Cart Merges)
CREATE TABLE IF NOT EXISTS order_cart_merges (
    order_id INTEGER NOT NULL,
    cart_session_id TEXT NOT NULL,
    merged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id, cart_session_id),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE
);

-- 索引策略 (Indices for Query Optimization)
CREATE INDEX IF NOT EXISTS idx_partners_code ON partners(main_code);
CREATE INDEX IF NOT EXISTS idx_partners_email ON partners(email);
CREATE INDEX IF NOT EXISTS idx_partner_codes_ref ON partner_codes(campaign_code);
CREATE INDEX IF NOT EXISTS idx_partner_codes_owner ON partner_codes(partner_id);
CREATE INDEX IF NOT EXISTS idx_product_specs_pid ON product_specs(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_num ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_partner ON orders(partner_id);
CREATE INDEX IF NOT EXISTS idx_orders_ref ON orders(referrer_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_items_spec ON order_items(spec_id);
CREATE INDEX IF NOT EXISTS idx_deductions_partner ON partner_deductions(partner_id);
CREATE INDEX IF NOT EXISTS idx_clicks_partner ON traffic_clicks(partner_id);
CREATE INDEX IF NOT EXISTS idx_clicks_code ON traffic_clicks(campaign_code);
CREATE INDEX IF NOT EXISTS idx_shipping_rates_cc ON shipping_rates(country_code);
CREATE INDEX IF NOT EXISTS idx_shipping_rate_cards_country ON shipping_rate_cards(country_code, is_active);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_cat ON articles(category);
CREATE INDEX IF NOT EXISTS idx_carts_partner ON carts(linked_partner_id);
CREATE INDEX IF NOT EXISTS idx_abandoned_status ON abandoned_checkouts(status);
CREATE INDEX IF NOT EXISTS idx_abandoned_token ON abandoned_checkouts(recovery_token);
CREATE INDEX IF NOT EXISTS idx_abandoned_expires ON abandoned_checkouts(expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_active_cart ON orders(session_id) WHERE session_id IS NOT NULL AND order_status = 'Pending';
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_checkout_attempt ON orders(checkout_attempt_id) WHERE checkout_attempt_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_deductions_order ON partner_deductions(partner_id, order_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_session_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment_status ON orders(fulfillment_status);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_order ON payment_attempts(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_status ON payment_attempts(status);
CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON payment_webhook_events(order_number);

-- Custom peptide synthesis inquiries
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

-- Contact page messages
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

-- Partner login sessions (24h D1-persisted)
CREATE TABLE IF NOT EXISTS partner_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_partner_sessions_token ON partner_sessions(token);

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
CREATE INDEX IF NOT EXISTS idx_regional_partners_sort ON regional_partners(sort_order, is_active);
