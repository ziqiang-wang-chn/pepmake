-- SQL Sync script for shipping_rates to Cloudflare D1 (pepmake-db)

CREATE TABLE IF NOT EXISTS shipping_rates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    country_code TEXT NOT NULL,
    country_name TEXT NOT NULL,
    channel_name TEXT NOT NULL,
    base_weight REAL NOT NULL DEFAULT 0.5,
    base_price REAL NOT NULL DEFAULT 15.0,
    extra_weight_unit REAL NOT NULL DEFAULT 0.5,
    extra_price REAL NOT NULL DEFAULT 5.0,
    free_shipping_threshold REAL DEFAULT 300.0,
    estimated_days TEXT DEFAULT '3-5 Days',
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Clean up existing rates to prevent duplicates before re-inserting
DELETE FROM shipping_rates;

INSERT INTO shipping_rates (country_code, country_name, channel_name, base_weight, base_price, extra_weight_unit, extra_price, free_shipping_threshold, estimated_days) VALUES
-- 欧洲专线 (Europe Special Line: 首重 $48 / 续重 $15)
('EU', 'Europe Region', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('DE', 'Germany', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('FR', 'France', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('IT', 'Italy', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('ES', 'Spain', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('NL', 'Netherlands', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('BE', 'Belgium', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),
('AT', 'Austria', 'Europe Dedicated Express', 0.5, 48.00, 0.5, 15.00, 350.00, '5-8 Days'),

-- 香港联邦 / 美加英专线 (HK FedEx Express: 首重 $71 / 续重 $10)
('US', 'United States', 'HK FedEx Priority Express', 0.5, 71.00, 0.5, 10.00, 350.00, '7-9 Days'),
('CA', 'Canada', 'HK FedEx Priority Express', 0.5, 71.00, 0.5, 10.00, 350.00, '7-9 Days'),
('GB', 'United Kingdom', 'HK FedEx Priority Express', 0.5, 71.00, 0.5, 10.00, 350.00, '7-9 Days'),
('HK_FEDEX', 'Hong Kong FedEx', 'HK FedEx Priority Express', 0.5, 71.00, 0.5, 10.00, 350.00, '7-9 Days'),

-- 大陆联邦 (Mainland FedEx Priority: 首重 $77 / 续重 $15)
('CN_FEDEX', 'Mainland FedEx', 'Mainland FedEx Priority', 0.5, 77.00, 0.5, 15.00, 400.00, '7-9 Days'),

-- 东南亚专线 (Southeast Asia Line: 首重 $44 / 续重 $15)
('SG', 'Singapore', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('MY', 'Malaysia', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('TH', 'Thailand', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('VN', 'Vietnam', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('PH', 'Philippines', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('ID', 'Indonesia', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),
('SEA', 'Southeast Asia Region', 'Southeast Asia Express', 0.5, 44.00, 0.5, 15.00, 300.00, '3-5 Days'),

-- 南美专线 (South America Line: 首重 $50 / 续重 $15)
('BR', 'Brazil', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('CL', 'Chile', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('AR', 'Argentina', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('CO', 'Colombia', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('MX', 'Mexico', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('PE', 'Peru', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),
('LATAM', 'South America Region', 'South America Line', 0.5, 50.00, 0.5, 15.00, 400.00, '12-15 Days'),

-- 全球默认备用 (Global Default Fallback: 首重 $48 / 续重 $15)
('DEFAULT', 'Global Default', 'Standard Global Direct Line', 0.5, 48.00, 0.5, 15.00, 350.00, '7-10 Days');
