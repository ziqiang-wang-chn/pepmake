-- SEO: normalize product display names (professional naming) and compliance-safe
-- category slugs. Names flow into product titles/slugs; categories become URLs.

UPDATE products SET name = 'BPC-157' WHERE name = 'BPC157';
UPDATE products SET name = 'TB-500' WHERE name = 'TB4';
UPDATE products SET name = 'AOD-9604' WHERE name = 'AOD 9064';
UPDATE products SET name = 'Epitalon' WHERE name = 'Epithalon';
UPDATE products SET name = 'IGF-1 LR3' WHERE name = 'IGF-1LR3';
UPDATE products SET name = 'CJC-1295 with DAC' WHERE name = 'CJC-1295 DAC';
UPDATE products SET name = 'Melanotan I' WHERE name = 'MT-1';
UPDATE products SET name = 'Melanotan II' WHERE name = 'MT-2';
UPDATE products SET name = 'BPC-157 + TB-500 Blend' WHERE name = 'BPC+TB Blend';
UPDATE products SET name = 'CJC-1295 + Ipamorelin Blend' WHERE name = 'CJC+Ipamorelin Blend';
UPDATE products SET name = 'Tesamorelin + Ipamorelin Blend' WHERE name = 'Tesamorelin+Ipamorelin Blend';
UPDATE products SET name = 'Cagrilintide + Semaglutide Blend' WHERE name = 'Cagrilintide+Semaglutide Blend';
UPDATE products SET name = 'Cagrilintide + Semaglutide Blend' WHERE name = 'CagriSema Blend';
UPDATE products SET name = 'Retatrutide + Cagrilintide Blend' WHERE name = 'Reta+Cagrilintide Blend';
UPDATE products SET name = 'Retatrutide + Cagrilintide Blend' WHERE name = 'RetaCagri Blend';
UPDATE products SET name = 'Semax + Selank Blend' WHERE name = 'Semax+Selank Blend';

UPDATE products SET category = 'longevity-research' WHERE category = 'anti-aging';
UPDATE products SET category = 'antimicrobial-research' WHERE category = 'antimicrobial';
UPDATE products SET category = 'antioxidant-research' WHERE category = 'antioxidant';
UPDATE products SET category = 'research-blends' WHERE category = 'blends';
UPDATE products SET category = 'copper-peptide-research' WHERE category = 'copper-peptides';
UPDATE products SET category = 'dermal-research' WHERE category = 'cosmetic';
UPDATE products SET category = 'glp-1-research' WHERE category = 'glp-1-agonists';
UPDATE products SET category = 'growth-hormone-research' WHERE category = 'growth-hormone';
UPDATE products SET category = 'hormone-research' WHERE category = 'hormone';
UPDATE products SET category = 'melanocortin-research' WHERE category = 'melanocortin';
UPDATE products SET category = 'metabolic-research' WHERE category = 'metabolic';
UPDATE products SET category = 'mitochondrial-research' WHERE category = 'mitochondrial';
UPDATE products SET category = 'neuropeptide-research' WHERE category = 'neuropeptide';
UPDATE products SET category = 'nootropic-research' WHERE category = 'nootropic';
UPDATE products SET category = 'tissue-repair-research' WHERE category = 'recovery-peptides';
UPDATE products SET category = 'lab-supplies' WHERE category = 'supplies';
