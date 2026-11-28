import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clampRate,
    creditGuard,
    decideReferralRates,
    normalizeEmail,
    selfReferralReason,
} from '../functions/_utils/partner-rules.js';

test('normalizeEmail trims and lowercases', () => {
    assert.equal(normalizeEmail('  Sarah@PepMake.com '), 'sarah@pepmake.com');
    assert.equal(normalizeEmail(null), '');
});

test('clampRate caps at MAX_RATE and drops negatives', () => {
    assert.equal(clampRate(0.1), 0.1);
    assert.equal(clampRate(0.5), 0.2);
    assert.equal(clampRate(-1), 0);
    assert.equal(clampRate('nope'), 0);
});

test('self referral detected by email case-insensitively', () => {
    assert.equal(
        selfReferralReason({ partnerEmail: 'Sarah@PepMake.com', customerEmail: 'sarah@pepmake.com' }),
        'email',
    );
});

test('self referral detected by phone digits', () => {
    assert.equal(
        selfReferralReason({ partnerPhone: '+1 (555) 010-2030', customerPhone: '15550102030' }),
        'phone',
    );
});

test('different buyer is not self referral', () => {
    assert.equal(
        selfReferralReason({ partnerEmail: 'sarah@pepmake.com', customerEmail: 'buyer@example.com' }),
        null,
    );
});

test('self referral voids discount as well as commission', () => {
    const rates = decideReferralRates({
        discountRate: 0.1, commissionRate: 0.05, selfReason: 'email',
    });
    assert.deepEqual(rates, { discountRate: 0, commissionRate: 0, blocked: true });
});

test('a referred order keeps the configured split, however many times the buyer returns', () => {
    const rates = decideReferralRates({
        discountRate: 0.1, commissionRate: 0.05, selfReason: null,
    });
    assert.deepEqual(rates, { discountRate: 0.1, commissionRate: 0.05, blocked: false });
});

test('no referral code means no benefit: the direct order keeps full price', () => {
    const rates = decideReferralRates({ discountRate: 0, commissionRate: 0, selfReason: null });
    assert.deepEqual(rates, { discountRate: 0, commissionRate: 0, blocked: false });
});

test('credit cannot be combined with a promo code', () => {
    const result = creditGuard({ useCredit: true, promoCode: 'SARAH20', discountRate: 0.1 });
    assert.equal(result.ok, false);
    assert.match(result.error, /full-price order/);
});

test('credit cannot be combined with a discount even without a code', () => {
    assert.equal(creditGuard({ useCredit: true, promoCode: null, discountRate: 0.1 }).ok, false);
});

test('credit is allowed on a full-price order', () => {
    assert.deepEqual(creditGuard({ useCredit: true, promoCode: null, discountRate: 0 }), { ok: true });
});

test('credit guard is a no-op when credit is not requested', () => {
    assert.deepEqual(creditGuard({ useCredit: false, promoCode: 'SARAH20', discountRate: 0.1 }), { ok: true });
});
