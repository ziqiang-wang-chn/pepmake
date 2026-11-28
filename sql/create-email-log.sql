-- Delivery log for transactional email (functions/_utils/email.js).
-- The Worker creates this table on first send (CREATE TABLE IF NOT EXISTS), so the
-- file exists for the record and for environments where the app user has no DDL.
CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_email TEXT NOT NULL,
    subject TEXT,
    status TEXT NOT NULL,          -- sent | failed | skipped
    attempts INTEGER NOT NULL DEFAULT 0,
    provider_id TEXT,              -- Resend message id
    error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_email_log_created ON email_log(created_at);
CREATE INDEX IF NOT EXISTS idx_email_log_status ON email_log(status);
