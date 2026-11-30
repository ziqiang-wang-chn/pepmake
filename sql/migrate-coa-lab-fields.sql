-- Adds independent laboratory report metadata to existing coa_records tables.
ALTER TABLE coa_records ADD COLUMN report_type TEXT NOT NULL DEFAULT 'factory_coa';
ALTER TABLE coa_records ADD COLUMN lab TEXT;
ALTER TABLE coa_records ADD COLUMN lab_report_id TEXT;
ALTER TABLE coa_records ADD COLUMN lab_result TEXT;
ALTER TABLE coa_records ADD COLUMN claim_evidence INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_coa_records_lab ON coa_records(lab);
CREATE INDEX IF NOT EXISTS idx_coa_records_report_type ON coa_records(report_type);
