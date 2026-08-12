-- Cleanup: remove all pre-launch test data (site not yet live).
-- FK-safe order: children before parents.

-- 1. Orders group
DELETE FROM order_items;
DELETE FROM order_cart_merges;
DELETE FROM payment_attempts;
DELETE FROM abandoned_checkouts;
DELETE FROM orders;

-- 2. Cart group (333 empty session stubs + orphans)
DELETE FROM cart_items;
DELETE FROM cart_aliases;
DELETE FROM carts;

-- 3. Affiliate group
DELETE FROM partner_deductions;
DELETE FROM partner_codes;
DELETE FROM partner_sessions;
DELETE FROM traffic_clicks;
DELETE FROM partners;

-- 4. Contact
DELETE FROM contact_messages;

-- 5. Fix regional_partners id with trailing space
UPDATE regional_partners SET id = 'christian' WHERE id = 'christian ';
