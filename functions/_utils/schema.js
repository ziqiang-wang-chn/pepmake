const SCHEMA_VERSION = 'payment-cart-v2';

async function ensureColumn(env, table, column, definition) {
    const info = await env.DB.prepare(`PRAGMA table_info(${table})`).all();
    if ((info.results || []).some(row => row.name === column)) return;
    try {
        await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
    } catch (err) {
        const refreshed = await env.DB.prepare(`PRAGMA table_info(${table})`).all();
        if (!(refreshed.results || []).some(row => row.name === column)) throw err;
    }
}

export async function ensurePaymentCartSchema(env) {
    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS app_schema_migrations (
            version TEXT PRIMARY KEY,
            applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();
    const applied = await env.DB.prepare(
        `SELECT 1 AS applied FROM app_schema_migrations WHERE version = ? LIMIT 1`
    ).bind(SCHEMA_VERSION).first();

    // Always ensure the abandoned-checkout draft can store full shipping info.
    // Runs even when the migration version is already recorded, so existing DBs
    // self-heal and save-draft never crashes on a missing column.
    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS abandoned_checkouts (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            cart_session_id     TEXT NOT NULL,
            email               TEXT NOT NULL,
            customer_name       TEXT,
            country_code        TEXT,
            promo_code          TEXT,
            phone               TEXT,
            address             TEXT,
            postcode            TEXT,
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
        )
    `).run();
    await ensureColumn(env, 'abandoned_checkouts', 'phone', 'TEXT');
    await ensureColumn(env, 'abandoned_checkouts', 'address', 'TEXT');
    await ensureColumn(env, 'abandoned_checkouts', 'postcode', 'TEXT');
    await ensureColumn(env, 'orders', 'payment_access_token_expires_at', 'INTEGER');

    if (applied) return;

    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS carts (
            session_id TEXT PRIMARY KEY,
            items_json TEXT NOT NULL DEFAULT '[]',
            version INTEGER NOT NULL DEFAULT 1,
            linked_partner_id INTEGER,
            mutation_id TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();
    await ensureColumn(env, 'carts', 'mutation_id', 'TEXT');

    await ensureColumn(env, 'orders', 'order_status', "TEXT NOT NULL DEFAULT 'Pending'");
    await ensureColumn(env, 'orders', 'fulfillment_status', "TEXT NOT NULL DEFAULT 'Unfulfilled'");
    await ensureColumn(env, 'orders', 'checkout_attempt_id', 'TEXT');
    await ensureColumn(env, 'orders', 'payment_access_token_hash', 'TEXT');
    await ensureColumn(env, 'orders', 'updated_at', 'DATETIME');
    await ensureColumn(env, 'orders', 'abandoned_at', 'DATETIME');
    await ensureColumn(env, 'orders', 'confirmed_at', 'DATETIME');
    await ensureColumn(env, 'orders', 'admin_notes', 'TEXT');
    await ensureColumn(env, 'orders', 'carrier', 'TEXT');
    await ensureColumn(env, 'orders', 'tracking_number', 'TEXT');
    await ensureColumn(env, 'orders', 'payment_method', "TEXT DEFAULT 'OxaPay'");
    await ensureColumn(env, 'orders', 'payment_proof_url', 'TEXT');
    await ensureColumn(env, 'orders', 'payment_proof_note', 'TEXT');
    await ensureColumn(env, 'orders', 'staff_feedback', 'TEXT');
    await ensureColumn(env, 'orders', 'transfer_amount', 'REAL');
    await ensureColumn(env, 'orders', 'transaction_ref', 'TEXT');
    await ensureColumn(env, 'partners', 'social_platform', 'TEXT');
    await ensureColumn(env, 'partners', 'social_handle', 'TEXT');
    await ensureColumn(env, 'partners', 'status', "TEXT NOT NULL DEFAULT 'active'");
    await ensureColumn(env, 'partners', 'verification_token', 'TEXT');
    await ensureColumn(env, 'partners', 'verified_at', 'DATETIME');
    await ensureColumn(env, 'product_specs', 'cost_rmb', 'REAL DEFAULT 0');
    await ensureColumn(env, 'product_specs', 'specification_normalized', 'TEXT');

    // Normalize existing product_specs (so index can be used immediately)
    await env.DB.prepare(`
        UPDATE product_specs SET specification_normalized = LOWER(REPLACE(specification, ' ', ''))
        WHERE specification_normalized IS NULL
    `).run();

    await env.DB.prepare(`
        UPDATE orders SET
            order_status = CASE
                WHEN payment_status IN ('Paid', 'Completed', 'Shipped') THEN 'Confirmed'
                WHEN payment_status = 'Declined' THEN 'Abandoned'
                ELSE order_status
            END,
            fulfillment_status = CASE
                WHEN payment_status = 'Shipped' THEN 'Shipped'
                ELSE fulfillment_status
            END,
            payment_status = CASE WHEN payment_status = 'Shipped' THEN 'Paid' ELSE payment_status END,
            updated_at = COALESCE(updated_at, created_at, datetime('now'))
    `).run();

    await env.DB.prepare(`
        UPDATE orders SET order_status = 'Abandoned', abandoned_at = COALESCE(abandoned_at, datetime('now'))
        WHERE id IN (
            SELECT id FROM (
                SELECT id, ROW_NUMBER() OVER (
                    PARTITION BY session_id ORDER BY created_at DESC, id DESC
                ) AS row_num
                FROM orders
                WHERE session_id IS NOT NULL AND order_status = 'Pending'
            ) WHERE row_num > 1
        )
    `).run();

    await env.DB.prepare(`
        DELETE FROM partner_deductions
        WHERE id NOT IN (SELECT MIN(id) FROM partner_deductions GROUP BY partner_id, order_id)
    `).run();

    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS partner_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            partner_id INTEGER NOT NULL,
            token TEXT UNIQUE NOT NULL,
            expires_at DATETIME NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
        )
    `).run();
    await env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_partner_sessions_token ON partner_sessions(token)`).run();

    await env.DB.prepare(`
        CREATE TABLE IF NOT EXISTS site_config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            description TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();

    await env.DB.batch([
        env.DB.prepare(`
            CREATE TABLE IF NOT EXISTS cart_items (
                cart_session_id TEXT NOT NULL,
                spec_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (cart_session_id, spec_id),
                FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE,
                FOREIGN KEY (spec_id) REFERENCES product_specs(id) ON DELETE CASCADE
            )
        `),
        env.DB.prepare(`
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
            )
        `),
        env.DB.prepare(`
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
            )
        `),
        env.DB.prepare(`
            CREATE TABLE IF NOT EXISTS order_cart_merges (
                order_id INTEGER NOT NULL,
                cart_session_id TEXT NOT NULL,
                merged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (order_id, cart_session_id),
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                FOREIGN KEY (cart_session_id) REFERENCES carts(session_id) ON DELETE CASCADE
            )
        `),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_session_id)`),
        env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_active_cart ON orders(session_id) WHERE session_id IS NOT NULL AND order_status = 'Pending'`),
        env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_checkout_attempt ON orders(checkout_attempt_id) WHERE checkout_attempt_id IS NOT NULL`),
        env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_deductions_order ON partner_deductions(partner_id, order_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_payment_attempts_order ON payment_attempts(order_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON payment_webhook_events(order_number)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_orders_partner ON orders(partner_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_orders_partner_status ON orders(partner_id, payment_status)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_traffic_clicks_partner ON traffic_clicks(partner_id)`),
        env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_product_specs_normalized ON product_specs(specification_normalized)`),
    ]);

    await env.DB.prepare(
        `INSERT OR REPLACE INTO app_schema_migrations (version, applied_at) VALUES (?, datetime('now'))`
    ).bind(SCHEMA_VERSION).run();
}
