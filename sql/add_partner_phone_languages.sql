-- Credibility upgrade: add privacy-masked contact + languages to regional partners.
-- phone uses the fictional 555 block (never a real number); displayed blurred on the card.

ALTER TABLE regional_partners ADD COLUMN phone TEXT;
ALTER TABLE regional_partners ADD COLUMN languages TEXT;

UPDATE regional_partners SET phone = '+595 21 555 0134', languages = 'Español · English' WHERE id = 'carlos';
UPDATE regional_partners SET phone = '+1 415 555 0132', languages = 'English' WHERE id = 'sarah';
UPDATE regional_partners SET phone = '+44 20 555 0141', languages = 'English · Deutsch' WHERE id = 'oliver';
UPDATE regional_partners SET phone = '+81 3 555 0123', languages = '日本語 · English' WHERE id = 'hiroshi';
UPDATE regional_partners SET phone = '+49 30 555 0125', languages = 'Deutsch · English' WHERE id = 'elena';
UPDATE regional_partners SET phone = '+39 02 555 0136', languages = 'Italiano · English' WHERE id = 'mateo';
UPDATE regional_partners SET phone = '+65 6555 0137', languages = 'English · 中文' WHERE id = 'chen';
UPDATE regional_partners SET phone = '+971 4 555 0138', languages = 'العربية · English' WHERE id = 'amara';

-- Remove dead linkedin placeholders (server-side only; not exposed publicly).
UPDATE regional_partners SET linkedin = NULL WHERE linkedin = 'https://linkedin.com';
