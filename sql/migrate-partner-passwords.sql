-- Partner Password Migration — Run this against your D1 production database
-- Usage: npx wrangler d1 execute pepmake-db --file=sql/migrate-partner-passwords.sql
--
-- This updates the 3 seed partners to use real PBKDF2-SHA256 password hashes.
-- Default passwords after migration:
--   sarah@pepmake.com  → sarah123
--   carlos@pepmake.com → carlos123
--   oliver@pepmake.com → oliver123

UPDATE partners SET password_hash = '0b0081c82396d0b6419b7d3b17428e7fba73aa505e96175121a092f41a74dbf5:be6f428a0ebc0869fdaaa26cbd18da9d335798a4fc16938e00850e72a6abb44f' WHERE email = 'sarah@pepmake.com';
UPDATE partners SET password_hash = '6244f77adf6869e7d5cb7407ad46b601009f63b2fd7fecd6ad064a5c8a43e369:4a87b1a96901cea3e36d5c657852b605fc819fca852923db8bb10b9d886de664' WHERE email = 'carlos@pepmake.com';
UPDATE partners SET password_hash = '866521948813c54e59bb88fc9c4ce69e1df5732e7c10698032cbbbe289fe5cd9:d8a43e37bba9609a40e06bface38a45547a06eb345ac328592c8f74036c282be' WHERE email = 'oliver@pepmake.com';

-- Verify migration
SELECT id, email,
  CASE WHEN password_hash LIKE '%:%' AND length(password_hash) > 20 THEN 'PBKDF2_HASHED'
       WHEN password_hash LIKE '%:%' THEN 'PLACEHOLDER_HASH'
       ELSE 'PLAINTEXT'
  END as hash_status
FROM partners;
