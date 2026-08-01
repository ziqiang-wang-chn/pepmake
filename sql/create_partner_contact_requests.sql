CREATE TABLE IF NOT EXISTS partner_contact_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    email TEXT NOT NULL,
    contact_type TEXT NOT NULL DEFAULT 'whatsapp',
    contact_value TEXT NOT NULL,
    country TEXT,
    requirement TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (partner_id) REFERENCES regional_partners(id)
);
CREATE INDEX IF NOT EXISTS idx_pcr_status ON partner_contact_requests(status);
CREATE INDEX IF NOT EXISTS idx_pcr_partner ON partner_contact_requests(partner_id);
