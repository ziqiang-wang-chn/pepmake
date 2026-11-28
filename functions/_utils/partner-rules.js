/**
 * Referral / store-credit policy helpers.
 *
 * Kept dependency-free so the rules can be unit tested with `node --test`
 * without a D1 binding or a Workers runtime.
 *
 * Rules encoded here (see reports/partner-test):
 * 1. A partner may never earn on their own purchase (self-referral).
 * 2. The benefit belongs to the link, not to the buyer: an order that arrives
 *    without a partner code pays no discount and no commission (a returning
 *    customer who walks in directly simply pays full price). A repeat buyer who
 *    clicks the link again is treated like any other referred order.
 * 3. Store credit can only pay for a full-price order: no promo code, no referral
 *    link, no discount, so commission cannot be stacked on top of a discount.
 */

export const MAX_RATE = 0.20;

export function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

export function clampRate(rate) {
    const value = Number(rate);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.min(value, MAX_RATE);
}

export function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
}

/**
 * @returns {'email'|'phone'|null} why the buyer is the partner themself
 */
export function selfReferralReason({ partnerEmail, partnerPhone, customerEmail, customerPhone }) {
    const partnerMail = normalizeEmail(partnerEmail);
    const customerMail = normalizeEmail(customerEmail);
    if (partnerMail && customerMail && partnerMail === customerMail) return 'email';

    const partnerDigits = normalizePhone(partnerPhone);
    const customerDigits = normalizePhone(customerPhone);
    if (partnerDigits && customerDigits && partnerDigits === customerDigits) return 'phone';

    return null;
}

/**
 * @param {object} input
 * @param {number} input.discountRate rate stored on the code
 * @param {number} input.commissionRate rate stored on the code
 * @param {string|null} input.selfReason result of selfReferralReason()
 * @returns {{discountRate:number, commissionRate:number, blocked:boolean}}
 */
export function decideReferralRates({ discountRate, commissionRate, selfReason }) {
    if (selfReason) {
        return { discountRate: 0, commissionRate: 0, blocked: true };
    }
    return {
        discountRate: clampRate(discountRate),
        commissionRate: clampRate(commissionRate),
        blocked: false,
    };
}

/**
 * Store credit eligibility. The customer must pay full price because commission
 * credit is not a discount channel.
 */
export function creditGuard({ useCredit, promoCode, discountRate }) {
    if (!useCredit) return { ok: true };
    if (promoCode || clampRate(discountRate) > 0) {
        return {
            ok: false,
            error: 'Store credit can only be applied to a full-price order. Remove the promo code or referral link and try again.',
        };
    }
    return { ok: true };
}
