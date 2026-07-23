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
(1, 'sarah@pepmake.com',  '0b0081c82396d0b6419b7d3b17428e7fba73aa505e96175121a092f41a74dbf5:be6f428a0ebc0869fdaaa26cbd18da9d335798a4fc16938e00850e72a6abb44f', 'SARAH20', 'Sarah Jenkins', 'Direct Partner', 0),
(2, 'carlos@pepmake.com', '6244f77adf6869e7d5cb7407ad46b601009f63b2fd7fecd6ad064a5c8a43e369:4a87b1a96901cea3e36d5c657852b605fc819fca852923db8bb10b9d886de664', 'CARLOS15', 'Carlos Mendez', 'Senior Agent', 0),
(3, 'oliver@pepmake.com', '866521948813c54e59bb88fc9c4ce69e1df5732e7c10698032cbbbe289fe5cd9:d8a43e37bba9609a40e06bface38a45547a06eb345ac328592c8f74036c282be', 'OLIVER10', 'Oliver Hansen', 'Clinical Partner', 0);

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

-- 6. Insert Initial Scientific Research Articles
INSERT INTO articles (slug, title, excerpt, content, category, author, author_role, published_at, read_time, tags, cover_image, is_published) VALUES
('retatrutide-triple-agonist-guide', 
 'Retatrutide (GIP/GLP-1/Glucagon Triple Agonist): Mechanism of Action & Synthesis Protocol', 
 'An in-depth scientific breakdown of Retatrutide triple-receptor agonist chemistry, HPLC purity verification, metabolic study protocols, and stability characteristics.', 
 '# Retatrutide (GIP/GLP-1/Glucagon Triple Agonist): Mechanism of Action & Synthesis Quality Analysis\n\n> **Notice for Researchers**: This document is published for laboratory study, bio-chemical research, and analytical purity evaluation purposes only.\n\n---\n\n## 1. Executive Summary & Receptor Affinity\n\n**Retatrutide** (LY3437943) represents a breakthrough in next-generation multi-target metabolic research peptides. Unlike single-target GLP-1 mono-agonists or dual GIP/GLP-1 co-agonists, Retatrutide engages **three distinct metabolic receptors simultaneously**:\n\n1. **GIP (Glucose-Dependent Insulinotropic Polypeptide)**: Enhances nutrient-stimulated insulin response and lipid homeostasis.\n2. **GLP-1 (Glucagon-Like Peptide-1)**: Regulates appetite signaling and gastric emptying kinetics.\n3. **Glucagon Receptor (GCGR)**: Promotes hepatic energy expenditure, thermogenesis, and lipolysis acceleration.\n\n| Receptor Target | Relative Affinity (vs Native Ligand) | Primary Physiological Target |\n| :--- | :--- | :--- |\n| **GIP Receptor** | 8.9x Higher Potency | Adipose & Insulin Homeostasis |\n| **GLP-1 Receptor** | 1.2x Equivalent Potency | Central Appetite Regulation |\n| **Glucagon (GCGR)** | 0.4x Balanced Potency | Hepatic Energy Expenditure |\n\n---\n\n## 2. Solid-Phase Peptide Synthesis (SPPS) & Purity Control\n\nAt **PEPMAKE Research Labs**, Retatrutide sequence chain assembly is executed using automated **Fmoc/tBu Solid-Phase Peptide Synthesis (SPPS)** on high-loading Rink Amide resin to ensure optimal amino acid coupling efficiency.\n\n### Key Quality Verification Standards:\n- **Mass Spectrometry (ESI-MS)**: Verifies exact molecular weight ($M_r = 4731.42 \\text{ g/mol}$).\n- **High-Performance Liquid Chromatography (HPLC)**: Validates chromatographic purity exceeding **99.5%**.\n- **Endotoxin Testing (LAL Assay)**: Confirms $< 0.05 \\text{ EU/mg}$ bacterial endotoxin thresholds.\n\n```bash\n# Analytical HPLC Gradient Method Parameters\nMobile Phase A: 0.1% Trifluoroacetic Acid (TFA) in Ultrapure H2O\nMobile Phase B: 0.1% TFA in Acetonitrile (HPLC Grade)\nGradient Flow Rate: 1.0 mL/min across C18 Reversed-Phase Column (4.6 x 250 mm)\nDetection Wavelength: UV 220 nm / 280 nm\n```\n\n---\n\n## 3. Laboratory Handling & Reconstitution Guidelines\n\nTo maintain peptide tertiary structure integrity and prevent monomeric aggregation:\n\n> [!IMPORTANT]\n> Always allow the lyophilized vial to equilibrate to ambient temperature ($20^\\circ\\text{C}-25^\\circ\\text{C}$) for 30 minutes before inserting the syringe needle to prevent moisture condensation.\n\n1. **Reconstitution Diluent**: Use Sterile Bacteriostatic Water ($0.9\\% \\text{ Benzyl Alcohol}$).\n2. **Reconstitution Motion**: Gently swirl the vial down the glass wall; **never shake vigorously** as shear stress induces protein denaturation.\n3. **Storage Range**: \n   - Lyophilized Powder: $-20^\\circ\\text{C}$ (Stable for up to 36 months).\n   - Reconstituted Liquid: $2^\\circ\\text{C}-8^\\circ\\text{C}$ (Stable for 28 days).\n\n---\n\n## 4. Conclusion & Ordering Verification\n\nPEPMAKE provides batch-specific **HPLC Chromatograms and Mass Spec Certificate of Analysis (COA)** for every batch of Retatrutide.\n\n*For inquiries regarding custom bulk synthesis or analytical validation reports, please consult our [COA Verification Portal](#/quality).*',
 'GLP-1 & Weight Loss',
 'Dr. Marcus Vance, Chief Peptide Chemist',
 'Ph.D. Bio-Organic Chemistry',
 '2026-07-15',
 '7 min read',
 'Retatrutide, Triple Agonist, HPLC Quality, Peptide Synthesis',
 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=80',
 1),
('bpc-157-tb-500-synergistic-repair-protocol',
 'Synergistic Cellular Repair: Comparative Study on BPC-157 Pentapeptide & TB-500',
 'A comprehensive comparative analysis of Body Protection Compound BPC-157 and Thymosin Beta-4 (TB-500) in extracellular matrix remodeling and tissue recovery.',
 '# Synergistic Cellular Repair: Comparative Study on BPC-157 Pentapeptide & TB-500\n\n> **Scientific Insight**: Combined administration of BPC-157 and TB-500 exhibits complementary bio-signaling pathways in ligament, tendon, and endothelial tissue repair models.\n\n---\n\n## 1. Mechanistic Overview of BPC-157 & TB-500\n\nBoth **BPC-157** (Body Protection Compound-157) and **TB-500** (Thymosin Beta-4 active fragment LKKTETQ) are widely studied for tissue repair acceleration, yet operate through distinct physiological mechanisms:\n\n### BPC-157 (Pentadecapeptide)\n- **Primary Pathway**: Upregulation of **VEGFR2** (Vascular Endothelial Growth Factor Receptor 2) and activation of the **FAK-Paxillin** signaling pathway.\n- **Key Function**: Accelerates granulation tissue formation, collagen deposition (Type I & Type III), and gastrointestinal mucosal lining protection.\n\n### TB-500 (Thymosin Beta-4 Fragment)\n- **Primary Pathway**: G-actin sequestration and cell motility regulation via actin polymerization.\n- **Key Function**: Promotes cell migration to damaged tissue sites, reduces inflammation markers (TNF-alpha), and inhibits fibrotic scar tissue formation.\n\n---\n\n## 2. Comparative Matrix\n\n| Characteristic | BPC-157 Pentapeptide | TB-500 (Thymosin Beta-4) |\n| :--- | :--- | :--- |\n| **Amino Acid Length** | 15 Amino Acids | 43 Amino Acids (Full) / 4 Fragment |\n| **Primary Focus** | Angiogenesis & Tendon Insertion | Actin Polymerization & Cell Migration |\n| **Solubility Profile** | Highly Water Soluble ($>10 \\text{ mg/mL}$) | Water Soluble |\n| **Ideal Storage** | $2^\\circ\\text{C}-8^\\circ\\text{C}$ Reconstituted | $-20^\\circ\\text{C}$ Long Term |\n\n---\n\n## 3. Laboratory Synthesis & Purity Protocols\n\n```javascript\n// Sample Mass Spectrometry Peak Identification Routine\nfunction verifyPeptideIdentity(sampleMass, theoreticalMass) {\n    const delta = Math.abs(sampleMass - theoreticalMass);\n    const ppmTolerance = (delta / theoreticalMass) * 1e6;\n    return {\n        isMatch: ppmTolerance <= 10.0,\n        ppmError: ppmTolerance.toFixed(2)\n    };\n}\n```\n\n> [!TIP]\n> High-purity BPC-157 should exhibit a single sharp HPLC peak at UV 214nm without trailing degradation products.\n\n---\n\n## 4. Reconstitution and Research Applications\n\nWhen preparing BPC-157 and TB-500 in dual laboratory protocols, researchers should ensure proper pH buffering ($pH 6.8 - 7.4$) to prevent peptide precipitation.',
 'Recovery & Healing',
 'Elena Rostova, Senior Biochemist',
 'Cell Biology Research Lead',
 '2026-07-10',
 '9 min read',
 'BPC-157, TB-500, Tissue Regeneration, Angiogenesis',
 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80',
 1);
