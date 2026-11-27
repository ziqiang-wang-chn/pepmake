-- Seed site_config table with initial values.
-- This table is the single source of truth for all site configuration.
-- Run: npx wrangler d1 execute pepmake-db --remote --file=sql/seed-site-config.sql

INSERT OR REPLACE INTO site_config (key, value, description) VALUES
('DEFAULT_DISCOUNT_RATE', '0.10', 'Default customer discount (0.10 = 10%) for partner main codes'),
('DEFAULT_COMMISSION_RATE', '0.10', 'Default partner commission (0.10 = 10%) for partner main codes'),
('MAX_TOTAL_ALLOCATION', '0.20', 'Max total margin (discount + commission) per campaign code'),
('MAX_SINGLE_RATE', '0.20', 'Max single-side rate (discount or commission) per campaign code'),

('US_FALLBACK_SHIPPING_CENTS', '4800', 'Fallback shipping cents for US when no DB rule exists'),
('INTL_FALLBACK_SHIPPING_CENTS', '7000', 'Fallback shipping cents for international when no DB rule exists'),

('UNDERPAID_TOLERANCE_CENTS', '50', 'Cents tolerance for underpaid detection ($0.50)'),
('PAYMENT_PROVIDER', 'OxaPay', 'Default payment provider name'),
('DEFAULT_CURRENCY', 'USD', 'Default currency for payments'),

('EXCHANGE_RATE_USD_RMB', '6.75', 'USD to RMB exchange rate for profit calculator'),

('ADMIN_JWT_TTL', '86400', 'Admin JWT token TTL in seconds (86400 = 24 hours)'),
('PARTNER_SESSION_TTL_HOURS', '24', 'Partner login session TTL in hours'),
('MIN_PASSWORD_LENGTH', '6', 'Minimum partner password length'),
('LOGIN_RATE_MAX', '5', 'Max admin login attempts per window'),
('LOGIN_RATE_WINDOW_MINUTES', '5', 'Admin login rate-limit window in minutes'),

('MAX_FILE_UPLOAD_MB', '25', 'Max file upload size for custom inquiries'),
('MAX_ORDER_ITEMS', '50', 'Max cart/order line items'),

('SITE_NAME', 'PEPMAKE', 'Brand name used in emails and UI'),
('RESEND_FROM_EMAIL', 'support@pepmake.com', 'From: email address for transactional emails'),
('STAFF_NOTIFY_EMAIL', 'orders@pepmake.com', 'Internal staff notification recipient (payments, proof uploads, etc.)'),
('SITE_URL', 'https://pepmake.com', 'Canonical site URL used in emails, sitemaps, redirects'),
('ALLOWED_ORIGIN', 'https://pepmake.com', 'CORS allowed origin for API responses'),

('PAYPAL_ACCOUNT', '546914290@qq.com', 'PayPal receiving account shown to customers at checkout'),
('WISE_PAY_LINK', 'https://wise.com/pay/me/zpxuy53', 'Wise payment link shown to customers at checkout'),
('WISE_TAG', 'zpxuy53', 'Wise payee tag shown to customers at checkout'),

('OXAPAY_API_URL', 'https://api.oxapay.com/merchants/request', 'OxaPay merchant API endpoint'),
('RESEND_API_URL', 'https://api.resend.com/emails', 'Resend email API endpoint');
