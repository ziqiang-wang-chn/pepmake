-- Seed/update PayPal & Wise receiving details in site_config.
-- These values are exposed via GET /api/site-config and rendered at checkout.
-- Run: npx wrangler d1 execute pepmake-db --remote --file=sql/seed-payment-config.sql

INSERT OR REPLACE INTO site_config (key, value, description) VALUES
('PAYPAL_ACCOUNT', '546914290@qq.com', 'PayPal receiving account shown to customers at checkout'),
('WISE_PAY_LINK', 'https://wise.com/pay/me/zpxuy53', 'Wise payment link shown to customers at checkout'),
('WISE_TAG', 'zpxuy53', 'Wise payee tag shown to customers at checkout');
