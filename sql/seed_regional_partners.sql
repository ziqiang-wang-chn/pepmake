-- Create regional_partners table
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

-- Seed existing partner data
INSERT OR REPLACE INTO regional_partners (id, name, title, code, country, region, avatar, description, caps_json, email, linkedin, sort_order) VALUES
('carlos', 'Ing. Carlos Ortiz', 'Latin America Regional Partner', 'PY', 'Paraguay', 'Latin America (LATAM)', '/images/carlos_avatar.webp', 'Securing zero-tariff customs routes, handling local logistics, and providing direct Spanish scientific advisory.', '["🛡️ Customs Guarantee","📦 Local Dispatch","💬 Spanish Advisor"]', 'paraguay@pepmake.com', 'https://linkedin.com', 1),
('sarah', 'Dr. Sarah Jenkins', 'North America Partner', 'US', 'United States', 'North America (NA)', '/images/sarah_avatar.webp', 'Advising on FDA customs import declarations, managing corporate B2B procurement, and cold-chain transport setup.', '["📄 FDA Compliance","💼 Corporate B2B","❄️ Cold-chain Lead"]', 'sarah.j@pepmake.com', 'https://linkedin.com', 2),
('oliver', 'Dr. Oliver Brooks', 'Europe Regional Partner', 'GB', 'United Kingdom', 'Europe (UK & EU)', '/images/oliver_avatar.webp', 'Guiding custom peptide reconstitution and solubility, and direct regional after-sales dispute resolution.', '["📖 Reconstitution Guide","🤝 Direct After-sales","🇪🇺 GDPR Secured"]', 'europe@pepmake.com', 'https://linkedin.com', 3),
('hiroshi', 'Dr. Hiroshi Tanaka', 'Asia-Pacific Partner', 'JP', 'Japan', 'Asia-Pacific (APAC)', '/images/carlos_avatar.webp', 'PMDA clearance guidance, Tokyo cold-chain warehousing, and direct Japanese B2B procurement support.', '["🇯🇵 PMDA Clearance","⚡ APAC Logistics","💬 Japanese Advisor"]', 'japan@pepmake.com', 'https://linkedin.com', 4),
('elena', 'Dr. Elena Rostova', 'Central Europe Partner', 'DE', 'Germany', 'Central Europe (DE/AT/CH)', '/images/sarah_avatar.webp', 'Managing EU REACH regulatory documentation, Frankfurt laboratory dispatch, and German technical support.', '["🇪🇺 REACH Compliance","🔬 Lab Grade Dispatch","🇩🇪 German Advisory"]', 'germany@pepmake.com', 'https://linkedin.com', 5),
('mateo', 'Dr. Mateo Rossi', 'Southern Europe Partner', 'IT', 'Italy', 'Southern Europe (IT/ES/GR)', '/images/oliver_avatar.webp', 'Custom peptide HPLC analytical review, Italian customs clearance, and Mediterranean logistics coordination.', '["📊 HPLC Review","🛃 Customs Transit","🇮🇹 Italian Support"]', 'italy@pepmake.com', 'https://linkedin.com', 6),
('chen', 'Dr. Chen Wei', 'Southeast Asia Partner', 'SG', 'Singapore', 'Southeast Asia (SEA)', '/images/carlos_avatar.webp', 'Managing HSA import permits, Singapore hub logistics, and bio-tech research team procurement.', '["🇸🇬 HSA Clearance","✈️ SEA Hub Delivery","🔬 R&D Support"]', 'singapore@pepmake.com', 'https://linkedin.com', 7),
('amara', 'Dr. Amara Diallo', 'Middle East Partner', 'AE', 'United Arab Emirates', 'Middle East (GCC)', '/images/sarah_avatar.webp', 'Dubai freezone customs clearance, temperature-controlled transit, and Arabic scientific consultation.', '["🇦🇪 Dubai Freezone","❄️ Thermal Transit","💬 Arabic Support"]', 'uae@pepmake.com', 'https://linkedin.com', 8);
