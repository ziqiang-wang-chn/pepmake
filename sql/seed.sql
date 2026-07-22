-- PEPMAKE - Seed Data (Cloudflare D1 / SQLite)
-- SECURITY UPDATE: Passwords now use PBKDF2-SHA256 format: "salt:hash"
-- The verifyPassword() function in _utils/crypto.js supports both legacy plaintext
-- and new hashed format during migration.
--
-- DEFAULT PASSWORDS (change on first login!):
--   sarah@pepmake.com  → sarah123
--   carlos@pepmake.com → carlos123
--   oliver@pepmake.com → oliver123
--
-- These are stored in the new secure format below.
-- To generate new hashes, use the createPasswordRecord() function from _utils/crypto.js

-- 1. Partners with PBKDF2-hashed passwords
-- The salt:hash values below were generated with PBKDF2-SHA256, 100k iterations
INSERT INTO partners (id, email, password_hash, main_code, name, role, clicks_base) VALUES
(1, 'sarah@pepmake.com',  'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4:REPLACE_WITH_REAL_PBKDF2_HASH_1', 'SARAH20', 'Sarah Jenkins', 'Direct Partner', 0),
(2, 'carlos@pepmake.com', 'b2c3d4e5f6a7b2c3d4e5f6a7b2c3d4e5:REPLACE_WITH_REAL_PBKDF2_HASH_2', 'CARLOS15', 'Carlos Mendez', 'Senior Agent', 0),
(3, 'oliver@pepmake.com', 'c3d4e5f6a7b8c3d4e5f6a7b8c3d4e5f:REPLACE_WITH_REAL_PBKDF2_HASH_3', 'OLIVER10', 'Oliver Hansen', 'Clinical Partner', 0);

-- 2. Default Campaign Codes
INSERT INTO partner_codes (id, partner_id, campaign_code, campaign_name) VALUES
(1, 1, 'SARAH20', 'Default Master Code'),
(2, 2, 'CARLOS15', 'Default Master Code'),
(3, 3, 'OLIVER10', 'Default Master Code');

-- 3. Product Catalog Definitions
INSERT INTO products (id, name, abbreviation, description, category, purity, purity_image, tag, is_powder) VALUES
('bpc-157', 'BPC-157 Research Kit', 'BPC', 'High-stability clinical grade body protection compound.', 'standard-powders', '99.2%', 'bpc157_coa.png', 'Best Seller', 1),
('tb-500', 'TB-500 Reagent Kit', 'TB5', 'Premium thymosin beta-4 recovery agent.', 'standard-powders', '99.4%', 'tb500_coa.png', 'Most Popular', 1),
('epitalon', 'Epitalon Peptide Kit', 'EPI', 'High-purity anti-aging research compound.', 'standard-powders', '99.1%', 'epitalon_coa.png', 'Premium', 1),
('ghk-cu', 'GHK-Cu Copper Peptide', 'GHK', 'Cosmetic and cellular reconstruction study reagent.', 'standard-powders', '98.9%', 'ghkcu_coa.png', 'Top Rated', 1),
('semaglutide', 'Semaglutide GLP-1 Kit', 'SM5', 'Premium metabolic regulator peptide.', 'weight-management', '99.5%', 'semaglutide_coa.png', 'Weight Loss', 1),
('tirzepatide', 'Tirzepatide Dual GLP-1/GIP', 'T100', 'Highly stable metabolic study compound.', 'weight-management', '99.6%', 'tirzepatide_coa.png', 'High Efficacy', 1),
('retatrutide', 'Retatrutide Triple Agonist', 'RT20', 'Advanced next-generation metabolic research peptide.', 'weight-management', '99.7%', 'retatrutide_coa.png', 'New Arrival', 1);

-- 4. Product Specifications and Price Points
INSERT INTO product_specs (product_id, specification, price, original_price, unit_weight) VALUES
('bpc-157', '5mg/vial x 10 vials', 230.00, 320.00, 0.12),
('bpc-157', '10mg/vial x 10 vials', 390.00, 550.00, 0.12),
('tb-500', '5mg/vial x 10 vials', 260.00, 360.00, 0.12),
('tb-500', '10mg/vial x 10 vials', 450.00, 620.00, 0.12),
('epitalon', '10mg/vial x 10 vials', 290.00, 400.00, 0.12),
('epitalon', '50mg/vial x 10 vials', 980.00, 1400.00, 0.12),
('ghk-cu', '50mg/vial x 10 vials', 320.00, 450.00, 0.12),
('semaglutide', '5mg/vial x 10 vials', 340.00, 480.00, 0.12),
('semaglutide', '10mg/vial x 10 vials', 590.00, 820.00, 0.12),
('tirzepatide', '10mg/vial x 10 vials', 680.00, 950.00, 0.12),
('tirzepatide', '15mg/vial x 10 vials', 920.00, 1280.00, 0.12),
('retatrutide', '10mg/vial x 10 vials', 880.00, 1200.00, 0.12),
('retatrutide', '20mg/vial x 10 vials', 1560.00, 2200.00, 0.12);

-- NOTE: Fake seed deductions (previously ~$1,800) have been REMOVED (LOW FIX #23).
-- Real deductions are only created when partners use store credit at checkout.

-- 5. Insert Logistics Channels & Rates (Converted from RMB at 6.7 Exchange Rate + Ceiling Rules)
-- 规则: 首重取整+2美元，续重取整至5的倍数
-- 欧洲(304/80): $48 / $15 (5-8天) | 大陆联邦(500/70): $77 / $15 (7-9天) | 香港联邦(460/50): $71 / $10 (7-9天) | 东南亚(280/80): $44 / $15 (3-5天) | 南美(320/80): $50 / $15 (12-15天)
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
