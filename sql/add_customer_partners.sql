-- Add 4 loyal-customer partners to the regional partner network.
-- Descriptions are compliance-safe (RUO: no human-use / medical claims).
INSERT OR REPLACE INTO regional_partners (id, name, title, code, country, region, avatar, description, caps_json, email, linkedin, phone, languages, sort_order, is_active) VALUES
('nick', 'Nick', 'United Kingdom Partner', 'GB', 'United Kingdom', 'Europe (UK & EU)', NULL, 'Fitness enthusiast and loyal customer who values verified purity and reliable delivery.', '["💪 Fitness Community","⭐ Repeat Buyer"]', '', NULL, '+44 74xx xx0487', 'English', 9, 1),
('giovanni', 'Giovanni', 'Colombia Partner', 'CO', 'Colombia', 'Latin America (LATAM)', NULL, 'Local buyer who verifies each batch COA before reordering.', '[]', '', NULL, '+57 31xxxx 3696', 'Español · English', 10, 1),
('mariano', 'Mariano', 'Argentina Partner', 'AR', 'Argentina', 'Latin America (LATAM)', NULL, 'Loyal returning buyer across Latin America.', '["⭐ Repeat Buyer"]', '', NULL, '+54 91xxxx28400', 'Español', 11, 1),
('jamie', 'Jamie', 'Ecuador Partner', 'EC', 'Ecuador', 'Latin America (LATAM)', NULL, 'Loyal returning buyer and fitness enthusiast.', '["💪 Fitness Community","⭐ Repeat Buyer"]', '', NULL, '+1 (916)xxx-8114', 'Español · English', 12, 1);
