-- Partner Password Migration Script
-- Run this against your D1 database to migrate from plaintext to PBKDF2 hashes.
--
-- Usage:
--   npx wrangler d1 execute pepmake-db --file=scripts/migrate-passwords.sql
--
-- WARNING: Run hash-passwords.mjs FIRST to generate the actual hash values,
-- then replace the placeholder hashes below with the real ones.

-- Step 1: Verify current state
-- SELECT id, email, password_hash FROM partners;

-- Step 2: Update passwords to PBKDF2 format
-- Replace these placeholder values with output from hash-passwords.js:

-- UPDATE partners SET password_hash = 'SALT:HASH_FROM_SCRIPT' WHERE email = 'sarah@pepmake.com';
-- UPDATE partners SET password_hash = 'SALT:HASH_FROM_SCRIPT' WHERE email = 'carlos@pepmake.com';
-- UPDATE partners SET password_hash = 'SALT:HASH_FROM_SCRIPT' WHERE email = 'oliver@pepmake.com';

-- Step 3: Clean up fake seed deductions (LOW FIX #23)
DELETE FROM partner_deductions WHERE order_id LIKE 'PM-DED-%';

-- Step 4: Reset fake click counts (LOW FIX #23)
-- UPDATE partners SET clicks_base = 0;

-- Step 5: Verify migration
-- SELECT id, email,
--   CASE WHEN password_hash LIKE '%:%' THEN 'HASHED' ELSE 'PLAINTEXT' END as format,
--   length(password_hash) as len
-- FROM partners;
