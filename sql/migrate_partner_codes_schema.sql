-- Migration script: Add custom discount/commission columns to partner_codes in remote D1
ALTER TABLE partner_codes ADD COLUMN customer_discount_rate REAL DEFAULT 0.10;
ALTER TABLE partner_codes ADD COLUMN partner_commission_rate REAL DEFAULT 0.10;
ALTER TABLE partner_codes ADD COLUMN validity_type TEXT DEFAULT 'permanent';
ALTER TABLE partner_codes ADD COLUMN valid_until DATETIME;
ALTER TABLE partner_codes ADD COLUMN usage_limit INTEGER;
ALTER TABLE partner_codes ADD COLUMN usage_count INTEGER DEFAULT 0;
