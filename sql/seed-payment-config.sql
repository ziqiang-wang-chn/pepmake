-- Seed/update PayPal & Wise receiving details in site_config.
-- These values are exposed via GET /api/site-config and rendered at checkout.
-- Run: npx wrangler d1 execute pepmake-db --remote --file=sql/seed-payment-config.sql

INSERT OR REPLACE INTO site_config (key, value, description) VALUES
('PAYPAL_ACCOUNT', '546914290@qq.com', 'PayPal receiving account shown to customers at checkout'),
('WISE_PAY_LINK', 'https://wise.com/pay/me/zpxuy53', 'Wise payment link shown to customers at checkout'),
('WISE_ACCOUNT_HOLDER', 'PEPMAKE LTD', 'Wise account holder name shown at checkout'),
('WISE_IBAN', 'BE71 9670 3528 7149', 'Wise IBAN shown at checkout'),
('WISE_BIC', 'TRWIBEB1XXX', 'Wise BIC/SWIFT shown at checkout');
