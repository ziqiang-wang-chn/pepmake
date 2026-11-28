/**
 * Wiring regression tests: they do not exercise the UI, they assert that the
 * anti-abuse rules are actually wired into the request path. Cheap to run in CI
 * and they fail loudly if someone reorders getPromotion/credit handling again.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('checkout guards store credit before applying it', () => {
    const src = read('functions/_utils/checkout-service.js');
    const guard = src.indexOf('creditGuard({');
    const apply = src.indexOf('await applyPartnerCredit(');
    assert.ok(guard > 0, 'creditGuard call missing');
    assert.ok(apply > 0, 'applyPartnerCredit call missing');
    assert.ok(guard < apply, 'credit must be guarded before it is applied');
    assert.match(src, /authenticatePartnerSession\(env, request\)/);
    assert.doesNotMatch(src, /verifyToken\(/);
});

test('store credit cannot coexist with a promo code', () => {
    const src = read('functions/_utils/partner-rules.js');
    assert.match(src, /promoCode \|\| clampRate\(discountRate\) > 0/);
    assert.match(src, /full-price order/);
});

test('self referral zeroes both rates and nothing else does', () => {
    const src = read('functions/_utils/partner-rules.js');
    assert.match(src, /if \(selfReason\) \{/);
    assert.match(src, /return \{ discountRate: 0, commissionRate: 0, blocked: true \}/);
});

test('repeat buyers are not blanket-blocked by checkout', () => {
    const src = read('functions/_utils/checkout-service.js');
    assert.doesNotMatch(src, /hasPriorPaidOrder|repeat_identity/);
    assert.match(src, /isSelfReferral: Boolean\(selfReason\)/);
});

test('orders store the rate snapshot and the block flag', () => {
    const src = read('functions/_utils/checkout-service.js');
    for (const column of ['discount_amount', 'partner_discount_rate', 'partner_commission_rate', 'self_referral_blocked', 'customer_ip']) {
        assert.ok(src.includes(column), column + ' is not written by checkout');
    }
    assert.match(src, /promoBlocked: promo\.blockedReason/);
});

test('limited-use codes are counted on payment, not on order creation', () => {
    const checkout = read('functions/_utils/checkout-service.js');
    const settlement = read('functions/_utils/payment-settlement.js');
    assert.doesNotMatch(checkout, /UPDATE partner_codes SET usage_count = usage_count \+ 1/);
    assert.match(settlement, /UPDATE partner_codes SET usage_count = COALESCE\(usage_count, 0\) \+ 1/);
});

test('partner dashboard exposes the per-order rate snapshot', () => {
    const src = read('functions/api/partner/dashboard.js');
    assert.match(src, /partner_commission_rate/);
    assert.match(src, /commissionBlocked: Boolean\(o\.self_referral_blocked\)/);
});

test('checkout UI clears the referral code when credit is selected', () => {
    const src = read('src/pages/Checkout.jsx');
    assert.match(src, /setUseCredit\(checked\)/);
    assert.match(src, /localStorage\.removeItem\('pepmake_ref'\)/);
    assert.match(src, /disabled=\{isRefPreFilled \|\| useCredit\}/);
});

test('checkout UI shows no payout marker for blocked referrals', () => {
    const src = read('src/pages/Affiliate.jsx');
    assert.match(src, /o\.commissionBlocked/);
    assert.match(src, /commissionRate \* 100/);
});

test('migration defines every column the code writes', () => {
    const sql = read('sql/migrate-partner-antiabuse.sql');
    for (const column of ['discount_amount', 'partner_discount_rate', 'partner_commission_rate', 'self_referral_blocked', 'customer_ip']) {
        assert.ok(sql.includes('ADD COLUMN ' + column), column + ' missing from migration');
    }
});

test('partner sets discount and commission independently', () => {
    const src = read('src/pages/Affiliate.jsx');
    assert.match(src, /id="rate-discount"/);
    assert.match(src, /id="rate-commission"/);
    // The single "commission = total - discount" derivation must be gone.
    assert.doesNotMatch(src, /const commissionRate = siteConfig\.maxTotalAllocation - discountRate/);
    assert.match(src, /discountRate \+ commissionRate > siteConfig\.maxTotalAllocation/);
});

test('campaign code API keeps an explicit 0% rate', () => {
    const src = read('functions/api/partner/codes.js');
    assert.doesNotMatch(src, /parseFloat\(discountRate\) \|\| safeDefault/);
    assert.doesNotMatch(src, /parseFloat\(commissionRate\) \|\| safeDefault/);
    assert.match(src, /const toRate = \(raw, fallback\) =>/);
});

test('checkout offers the partner CTA when no referral is attached', () => {
    const src = read('src/pages/Checkout.jsx');
    assert.match(src, /!referrerCode\.trim\(\) && !loggedPartner/);
    assert.match(src, /checkout\.becomePartnerTitle/);
    assert.match(src, /className="btn btn-outline btn-sm">\{t\('checkout\.becomePartnerCta'\)\}/);
});

test('total amount never wraps onto two lines', () => {
    const src = read('src/pages/Checkout.jsx');
    assert.match(src, /whiteSpace: 'nowrap', flexShrink: 0/);
});

