import { quoteShipping } from './shipping.js';
import { jsonResponse, errorResponse } from './response.js';
import {
    validateEmail, validatePhone, validateName,
    validatePostalCode, validateCountryCode, validateAddress,
} from './validation.js';
import { generateUUID, generateSalt, sha256Hex } from './crypto.js';
import { authenticatePartnerSession } from './partner-session.js';
import { creditGuard, decideReferralRates, selfReferralReason } from './partner-rules.js';
import { appendCartCookie, getCartSession, isSameOriginRequest } from './cart-session.js';
import { loadCart, loadCheckoutCart, replaceCartItems } from './cart.js';
import { createOxaPayment } from './oxapay.js';
import { sendEmail, orderCreatedEmail, sendStaffNotification, staffNewOrderNotifyHtml } from './email.js';
import { ensurePaymentCartSchema } from './schema.js';
import { getNumber } from './site-config.js';
import { generateOrderNumber } from './order-number.js';
import { checkRateLimit } from './rate-limit.js';

function dollars(cents) {
    return Number((cents / 100).toFixed(2));
}

function sanitizePromoCode(value) {
    const cleaned = String(value || '').toUpperCase().trim().replace(/[^A-Z0-9-]/g, '');
    return cleaned.length >= 2 && cleaned.length <= 50 ? cleaned : null;
}

async function getPromotion(env, promoCode, customer = {}) {
    const empty = {
        discountRate: 0, commissionRate: 0, partnerId: null, campaignCode: null,
        isCustom: false, isSelfReferral: false, blockedReason: null,
    };
    if (!promoCode) return empty;

    const campaign = await env.DB.prepare(`
        SELECT c.*, p.email AS partner_email, p.status AS partner_status
        FROM partner_codes c
        JOIN partners p ON p.id = c.partner_id
        WHERE c.campaign_code = ? LIMIT 1
    `).bind(promoCode).first();

    let match = null;
    if (campaign && campaign.partner_status === 'active') {
        const timeValid = campaign.validity_type !== 'time-bound' || !campaign.valid_until || new Date(campaign.valid_until) >= new Date();
        const usageValid = !campaign.usage_limit || Number(campaign.usage_count || 0) < Number(campaign.usage_limit);
        if (timeValid && usageValid) {
            match = {
                discountRate: Number(campaign.customer_discount_rate || 0),
                commissionRate: Number(campaign.partner_commission_rate || 0),
                partnerId: campaign.partner_id,
                campaignCode: campaign.campaign_code,
                isCustom: true,
                partnerEmail: campaign.partner_email,
            };
        }
    }

    if (!match) {
        const partner = await env.DB.prepare(
            `SELECT id, email, main_code, status FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(promoCode).first();
        if (!partner || partner.status !== 'active') return empty;

        const defaultDiscount = await getNumber(env, 'DEFAULT_DISCOUNT_RATE');
        const defaultCommission = await getNumber(env, 'DEFAULT_COMMISSION_RATE');
        match = {
            discountRate: Number.isFinite(defaultDiscount) ? defaultDiscount : 0.10,
            commissionRate: Number.isFinite(defaultCommission) ? defaultCommission : 0.05,
            partnerId: partner.id,
            campaignCode: null,
            isCustom: false,
            partnerEmail: partner.email,
        };
    }

    const selfReason = selfReferralReason({
        partnerEmail: match.partnerEmail,
        customerEmail: customer.email,
    });
    const rates = decideReferralRates({
        discountRate: match.discountRate,
        commissionRate: match.commissionRate,
        selfReason,
    });

    return {
        discountRate: rates.discountRate,
        commissionRate: rates.commissionRate,
        partnerId: match.partnerId,
        campaignCode: match.campaignCode,
        isCustom: match.isCustom,
        isSelfReferral: Boolean(selfReason),
        blockedReason: selfReason ? `self_referral:${selfReason}` : null,
    };
}

async function authenticateCreditPartner(request, env) {
    // Partner portal sessions use an opaque psk_ token stored in partner_sessions,
    // not a JWT. Validating it as a JWT made store credit permanently unusable.
    return authenticatePartnerSession(env, request);
}

async function availableCreditCents(env, partnerId) {
    const row = await env.DB.prepare(`
        SELECT MAX(0,
            COALESCE((SELECT ROUND(SUM(partner_commission_amount) * 100) FROM orders
                      WHERE partner_id = ? AND payment_status = 'Paid'), 0)
            - COALESCE((SELECT ROUND(SUM(amount) * 100) FROM partner_deductions
                        WHERE partner_id = ?), 0)
        ) AS available
    `).bind(partnerId, partnerId).first();
    return Math.max(0, Math.round(Number(row?.available || 0)));
}

async function applyPartnerCredit(env, order, partnerId, requestedCents) {
    await env.DB.prepare(`DELETE FROM partner_deductions WHERE order_id = ?`).bind(order.order_number).run();
    if (!partnerId || requestedCents <= 0) return 0;

    // Commission is earned on the goods subtotal, so credit can only spend on it:
    // shipping is always the customer's own money. Clamp to what is actually
    // available so a smaller balance still offsets partially instead of
    // silently applying nothing.
    const appliedCents = Math.min(requestedCents, await availableCreditCents(env, partnerId));
    if (appliedCents <= 0) return 0;

    await env.DB.prepare(`
        INSERT INTO partner_deductions (partner_id, order_id, amount, method, status, created_at)
        VALUES (?, ?, ?, 'Store Credit Offset', 'Applied', datetime('now'))
        ON CONFLICT(partner_id, order_id) DO UPDATE SET
            amount = excluded.amount, status = 'Applied', created_at = datetime('now')
    `).bind(partnerId, order.order_number, dollars(appliedCents)).run();

    const deduction = await env.DB.prepare(`
        SELECT amount FROM partner_deductions WHERE partner_id = ? AND order_id = ? LIMIT 1
    `).bind(partnerId, order.order_number).first();
    return Math.round(Number(deduction?.amount || 0) * 100);
}

function queueOrderEmail(context, env, order, items, appliedCreditCents, actionUrl, payLink = null) {
    const html = orderCreatedEmail(
        {
            order_number: order.order_number,
            customerName: order.customer_name,
            subtotal: Number(order.subtotal || 0),
            discount: 0,
            shippingFee: Number(order.shipping_fee || 0),
            finalTotal: Number(order.final_total || 0),
            shippingAddress: order.shipping_address,
            shippingCountry: order.shipping_country,
            postalCode: order.postal_code,
            payment_status: order.payment_status,
            payment_method: order.payment_method,
            createdAt: order.created_at,
        },
        items.map(i => ({ name: i.name, specName: i.specName, price: dollars(i.unitPriceCents), quantity: i.quantity })),
        actionUrl,
        dollars(appliedCreditCents),
        payLink
    );

    const promise = sendEmail({
        env,
        to: order.customer_email,
        subject: `[PEPMAKE] Order Confirmation - ${order.order_number}`,
        htmlText: html,
    }).catch(err => console.error(JSON.stringify({ event: 'order_email_failed', orderNumber: order.order_number, error: err.message })));
    context.waitUntil(promise);
}

function orderResponse(order, extras = {}) {
    return {
        success: true,
        orderNumber: order.order_number,
        finalTotal: Number(order.final_total),
        shippingFee: Number(order.shipping_fee || 0),
        shippingService: order.shipping_service || null,
        shippingCardKey: order.shipping_card_key || null,
        creditApplied: Number(order.credit_offset || 0),
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        ...extras,
    };
}

export async function processCheckout(context, { requestedOrderNumber = null } = {}) {
    const { request, env } = context;
    try {
        if (!isSameOriginRequest(request)) return errorResponse('Invalid request origin.', 403);
        // Unauthenticated POST that creates orders and triggers payment links and
        // emails: without a cap a script can flood the orders table and the mail
        // provider. Renewals (requestedOrderNumber set) are exempt so a customer
        // retrying a payment link is never locked out.
        if (!requestedOrderNumber) {
            const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
            const allowed = await checkRateLimit(env, 'checkout-submit', ip, 8, 600);
            if (!allowed) {
                return errorResponse('Too many checkout attempts. Please wait a few minutes and try again.', 429);
            }
        }
        await ensurePaymentCartSchema(env);
        const body = await request.json();

        // Store credit is a partner-only payment method. Authenticate before any
        // field validation so an anonymous request always gets the documented
        // 401 instead of a generic "Required field is empty." 400.
        let creditPartnerId = null;
        if (body.useCredit) {
            creditPartnerId = await authenticateCreditPartner(request, env);
            if (!creditPartnerId) return errorResponse('Partner authentication is required to use credit.', 401);
        }

        const session = await getCartSession(request, env);
        const checkoutAttemptId = String(body.checkoutAttemptId || '').trim();
        if (!/^[A-Fa-f0-9-]{16,64}$/.test(checkoutAttemptId)) {
            return appendCartCookie(errorResponse('Invalid checkout attempt.', 400), session.setCookie);
        }

        const priorAttempt = await env.DB.prepare(`
            SELECT * FROM orders WHERE checkout_attempt_id = ? AND session_id = ? LIMIT 1
        `).bind(checkoutAttemptId, session.sessionId).first();
        if (priorAttempt) {
            if (priorAttempt.payment_status === 'Paid' || (priorAttempt.pay_link && priorAttempt.payment_status === 'Pending')) {
                return appendCartCookie(jsonResponse(orderResponse(priorAttempt, { payLink: priorAttempt.pay_link || null })), session.setCookie);
            }
        }

        const name = validateName(body.customerName || '');
        const email = validateEmail(body.customerEmail || '');
        const phone = validatePhone(body.customerPhone || '');
        const country = validateCountryCode(body.shippingCountry || '');
        const address = validateAddress(body.shippingAddress || '');
        const postal = validatePostalCode(body.postalCode || '');
        // Crypto only: Wise/PayPal manual payments were retired (frontend no longer offers them).
        // Legacy manual-proof uploads are still handled by /api/checkout/upload-proof.
        const paymentMethod = 'OxaPay';
        // Field-by-field errors: the generic "Required field is empty." text made
        // it impossible to tell which input the server rejected (CHK-006).
        const FIELD_LABELS = {
            name: 'Name', email: 'Email', phone: 'Phone',
            country: 'Country', address: 'Address', postal: 'Postal code',
        };
        for (const [field, result] of Object.entries({ name, email, phone, country, address, postal })) {
            if (!result.valid) {
                const error = result.error === 'Required field is empty.'
                    ? `${FIELD_LABELS[field]} is required.`
                    : result.error;
                return appendCartCookie(errorResponse(error, 400), session.setCookie);
            }
        }

        const cartItems = await loadCheckoutCart(env, session.sessionId);
        if (cartItems.length === 0) return appendCartCookie(errorResponse('Cart is empty.', 400), session.setCookie);

        const activeOrder = await env.DB.prepare(`
            SELECT * FROM orders WHERE session_id = ? AND order_status = 'Pending'
            ORDER BY created_at DESC, id DESC LIMIT 1
        `).bind(session.sessionId).first();
        if (requestedOrderNumber && activeOrder?.order_number !== requestedOrderNumber) {
            return appendCartCookie(errorResponse('Pending order not found for this cart.', 409), session.setCookie);
        }

        const promo = await getPromotion(env, sanitizePromoCode(body.promoCode), {
            email: email.value,
            phone: phone.value,
            address: address.value,
            postal: postal.value,
        });
        const baseSubtotalCents = cartItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
        const discountCents = Math.round(baseSubtotalCents * promo.discountRate);
        const subtotalCents = baseSubtotalCents - discountCents;
        const totalWeight = Number(cartItems.reduce((sum, item) => sum + item.unitWeight * item.quantity, 0).toFixed(2));
        const shippingQuote = await quoteShipping(env, country.value, totalWeight, { cardKey: body.shippingService });
        // No rate card covers this destination or weight: park the order for a manual quote
        // instead of charging an invented amount.
        if (shippingQuote.manualQuote) {
            return appendCartCookie(errorResponse('Shipping to this destination needs a manual quote. Contact us and we will confirm the freight before payment.', 409), session.setCookie);
        }
        const shippingCents = shippingQuote.cents;
        const shippingRule = shippingQuote.rule;
        const shippingService = shippingRule?.channel_name
            ? `${shippingRule.carrier_name && shippingRule.carrier_name !== shippingRule.channel_name ? `${shippingRule.carrier_name} · ` : ''}${shippingRule.channel_name}`
            : null;
        const shippingCardKey = shippingRule?.card_key || body.shippingService || null;
        const beforeCreditCents = subtotalCents + shippingCents;
        const commissionCents = promo.isSelfReferral ? 0 : Math.round(subtotalCents * promo.commissionRate);

        if (body.useCredit) {
            // Store credit is commission, not a discount channel: refuse to stack it
            // on a promo code or referral link so credit cannot buy discounted goods.
            const guard = creditGuard({
                useCredit: true,
                promoCode: sanitizePromoCode(body.promoCode),
                discountRate: promo.discountRate,
            });
            if (!guard.ok) return appendCartCookie(errorResponse(guard.error, 400), session.setCookie);

            if (!creditPartnerId) return appendCartCookie(errorResponse('Partner authentication is required to use credit.', 401), session.setCookie);
        }

        const orderNumber = activeOrder?.order_number || generateOrderNumber(generateUUID());
        if (!activeOrder) {
            await env.DB.prepare(`
                INSERT OR IGNORE INTO orders (
                    order_number, customer_name, customer_email, customer_phone,
                    shipping_country, shipping_address, postal_code, total_weight,
                    subtotal, shipping_fee, shipping_service, shipping_card_key, credit_offset, final_total,
                    partner_commission_amount, referrer_code, partner_id,
                    discount_amount, partner_discount_rate, partner_commission_rate,
                    self_referral_blocked, customer_ip,
                    payment_status, order_status, fulfillment_status,
                    session_id, checkout_attempt_id, payment_method, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                          'Pending', 'Pending', 'Unfulfilled', ?, ?, ?, datetime('now'), datetime('now'))
            `).bind(
                orderNumber, name.value, email.value, phone.value,
                country.value, address.value, postal.value, totalWeight,
                dollars(subtotalCents), dollars(shippingCents), shippingService, shippingCardKey, dollars(beforeCreditCents),
                dollars(commissionCents), promo.campaignCode, promo.partnerId,
                dollars(discountCents), promo.discountRate, promo.commissionRate,
                promo.blockedReason ? 1 : 0, request.headers.get('CF-Connecting-IP') || null,
                session.sessionId, checkoutAttemptId, paymentMethod,
            ).run();
        }

        let order = await env.DB.prepare(`
            SELECT * FROM orders WHERE session_id = ? AND order_status = 'Pending'
            ORDER BY created_at DESC, id DESC LIMIT 1
        `).bind(session.sessionId).first();
        if (!order) return appendCartCookie(errorResponse('Unable to reserve the pending order.', 409), session.setCookie);

        const statements = [
            env.DB.prepare(`
                UPDATE orders SET
                    customer_name = ?, customer_email = ?, customer_phone = ?,
                    shipping_country = ?, shipping_address = ?, postal_code = ?,
                    total_weight = ?, subtotal = ?, shipping_fee = ?, shipping_service = ?, shipping_card_key = ?,
                    credit_offset = 0, final_total = ?, partner_commission_amount = ?, referrer_code = ?, partner_id = ?,
                    discount_amount = ?, partner_discount_rate = ?, partner_commission_rate = ?,
                    self_referral_blocked = ?, customer_ip = ?,
                    payment_status = 'Pending', fulfillment_status = 'Unfulfilled',
                    checkout_attempt_id = ?, pay_link = NULL, payment_id = NULL,
                    payment_access_token_hash = NULL, updated_at = datetime('now')
                WHERE id = ? AND order_status = 'Pending'
            `).bind(
                name.value, email.value, phone.value, country.value, address.value, postal.value,
                totalWeight, dollars(subtotalCents), dollars(shippingCents), shippingService, shippingCardKey,
                dollars(beforeCreditCents), dollars(commissionCents), promo.campaignCode, promo.partnerId,
                dollars(discountCents), promo.discountRate, promo.commissionRate,
                promo.blockedReason ? 1 : 0, request.headers.get('CF-Connecting-IP') || null,
                checkoutAttemptId, order.id,
            ),
            env.DB.prepare(`DELETE FROM order_items WHERE order_id = ?`).bind(order.id),
            env.DB.prepare(`DELETE FROM order_cart_merges WHERE order_id = ?`).bind(order.id),
        ];
        for (const item of cartItems) {
            statements.push(env.DB.prepare(`
                INSERT INTO order_items
                    (order_id, spec_id, product_id, product_name, specification, unit_price, quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).bind(order.id, item.specId, item.productId, item.name, item.specName, dollars(item.unitPriceCents), item.quantity));
        }
        // Limited-use codes are counted when the order is actually paid (payment-settlement.js),
        // not here: incrementing at creation let abandoned or failed checkouts burn the quota.
        await env.DB.batch(statements);

        // Credit can only offset the goods subtotal; shipping stays payable so
        // partner commission never pays for logistics it was never charged on.
        const requestedCreditCents = body.useCredit ? subtotalCents : 0;
        const appliedCreditCents = await applyPartnerCredit(env, order, creditPartnerId, requestedCreditCents);
        let finalCents = Math.max(0, beforeCreditCents - appliedCreditCents);

        await env.DB.prepare(`
            UPDATE orders SET credit_offset = ?, final_total = ?, updated_at = datetime('now') WHERE id = ?
        `).bind(dollars(appliedCreditCents), dollars(finalCents), order.id).run();
        order = await env.DB.prepare(`SELECT * FROM orders WHERE id = ?`).bind(order.id).first();

        const accessToken = generateSalt(32);
        let payment = { success: true, payLink: null };

        if (finalCents === 0) {
            const accessTokenHash = await sha256Hex(accessToken);
            const settled = [
                env.DB.prepare(`
                    UPDATE orders SET payment_status = 'Paid', order_status = 'Confirmed',
                        payment_access_token_hash = ?, payment_access_token_expires_at = ?,
                        confirmed_at = datetime('now'), updated_at = datetime('now')
                    WHERE id = ?
                `).bind(accessTokenHash, Math.floor(Date.now() / 1000) + 30 * 86400, order.id),
                env.DB.prepare(`
                    INSERT INTO payment_attempts
                        (order_id, provider, amount_cents, currency, status, created_at, updated_at)
                    VALUES (?, 'StoreCredit', 0, 'USD', 'Paid', datetime('now'), datetime('now'))
                `).bind(order.id),
            ];
            // Fully-credit order is paid immediately, so count the limited-use code now.
            if (promo.isCustom && promo.campaignCode) {
                settled.push(env.DB.prepare(
                    `UPDATE partner_codes SET usage_count = COALESCE(usage_count, 0) + 1 WHERE campaign_code = ?`
                ).bind(promo.campaignCode));
            }
            await env.DB.batch(settled);
            // Order is fully covered (store credit) — clear the cart now, it's already Paid.
            const settledCart = await loadCart(env, session.sessionId);
            await replaceCartItems(env, session.sessionId, [], settledCart.version);
        } else {
            payment = await createOxaPayment({
                request, env, order, accessToken,
                description: `Order ${order.order_number} - PEPMAKE`,
            });
            if (!payment.success) {
                await env.DB.prepare(`
                    INSERT OR IGNORE INTO order_cart_merges (order_id, cart_session_id, merged_at)
                    VALUES (?, ?, datetime('now'))
                `).bind(order.id, session.sessionId).run();
                sendStaffNotification(
                    context, env,
                    `[STAFF] ACTION NEEDED: payment link failed — ${order.order_number}`,
                    staffNewOrderNotifyHtml(
                        order,
                        cartItems.map(i => ({ name: i.name, specName: i.specName, price: dollars(i.unitPriceCents), quantity: i.quantity })),
                        `Payment link creation failed: ${payment.error || 'unknown error'}. The order is saved, but the customer cannot pay until a link is issued manually.`,
                    ),
                );
                return appendCartCookie(jsonResponse({
                    success: false,
                    orderSaved: true,
                    orderNumber: order.order_number,
                    finalTotal: order.final_total,
                    error: payment.error,
                }, 502), session.setCookie);
            }
        }

        order = await env.DB.prepare(`SELECT * FROM orders WHERE id = ?`).bind(order.id).first();

        const origin = new URL(request.url).origin;
        const actionUrl = finalCents === 0
            ? `${origin}/checkout?status=return&orderId=${encodeURIComponent(order.order_number)}&accessToken=${encodeURIComponent(accessToken)}`
            : `${origin}/checkout?orderId=${encodeURIComponent(order.order_number)}&action=pay&accessToken=${encodeURIComponent(accessToken)}`;
        queueOrderEmail(context, env, order, cartItems, appliedCreditCents, actionUrl, payment.payLink || null);
        sendStaffNotification(
            context, env,
            `[STAFF] New order ${order.order_number} — $${Number(order.final_total || 0).toFixed(2)}${finalCents === 0 ? ' (store credit)' : ' (awaiting payment)'}`,
            staffNewOrderNotifyHtml(
                order,
                cartItems.map(i => ({ name: i.name, specName: i.specName, price: dollars(i.unitPriceCents), quantity: i.quantity })),
                finalCents === 0 ? `Fully covered by store credit ($${dollars(appliedCreditCents)}). Order was marked Paid without a payment gateway step.` : null,
            ),
        );

        return appendCartCookie(jsonResponse(orderResponse(order, {
            payLink: payment.payLink,
            paymentMethod,
            discountApplied: promo.discountRate > 0,
            isSelfReferral: promo.isSelfReferral,
            promoBlocked: promo.blockedReason,
        })), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'checkout_failed', error: err.message, stack: err.stack }));
        return errorResponse('An unexpected error occurred. Please try again.', 500);
    }
}
