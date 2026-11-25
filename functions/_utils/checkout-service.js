import { jsonResponse, errorResponse } from './response.js';
import {
    validateEmail, validatePhone, validateName,
    validatePostalCode, validateCountryCode, validateAddress,
} from './validation.js';
import { generateUUID, generateSalt, sha256Hex, verifyToken } from './crypto.js';
import { appendCartCookie, getCartSession, isSameOriginRequest } from './cart-session.js';
import { loadCart, loadCheckoutCart, replaceCartItems } from './cart.js';
import { createOxaPayment } from './oxapay.js';
import { sendEmail, orderCreatedEmail, sendStaffNotification, staffNewOrderNotifyHtml } from './email.js';
import { ensurePaymentCartSchema } from './schema.js';
import { getNumber } from './site-config.js';

function dollars(cents) {
    return Number((cents / 100).toFixed(2));
}

function sanitizePromoCode(value) {
    const cleaned = String(value || '').toUpperCase().trim().replace(/[^A-Z0-9-]/g, '');
    return cleaned.length >= 2 && cleaned.length <= 50 ? cleaned : null;
}

async function getPromotion(env, promoCode, customerEmail) {
    if (!promoCode) return { discountRate: 0, commissionRate: 0, partnerId: null, campaignCode: null, isCustom: false, isSelfReferral: false };

    const campaign = await env.DB.prepare(`
        SELECT c.*, p.email AS partner_email, p.status AS partner_status
        FROM partner_codes c
        JOIN partners p ON p.id = c.partner_id
        WHERE c.campaign_code = ? LIMIT 1
    `).bind(promoCode).first();

    if (campaign && campaign.partner_status === 'active') {
        const timeValid = campaign.validity_type !== 'time-bound' || !campaign.valid_until || new Date(campaign.valid_until) >= new Date();
        const usageValid = !campaign.usage_limit || Number(campaign.usage_count || 0) < Number(campaign.usage_limit);
        if (timeValid && usageValid) {
            return {
                discountRate: Number(campaign.customer_discount_rate || 0),
                commissionRate: Number(campaign.partner_commission_rate || 0),
                partnerId: campaign.partner_id,
                campaignCode: campaign.campaign_code,
                isCustom: true,
                isSelfReferral: String(campaign.partner_email || '').toLowerCase() === customerEmail,
            };
        }
    }

    const partner = await env.DB.prepare(
        `SELECT id, email, main_code, status FROM partners WHERE main_code = ? LIMIT 1`
    ).bind(promoCode).first();
    if (!partner || partner.status !== 'active') {
        return { discountRate: 0, commissionRate: 0, partnerId: null, campaignCode: null, isCustom: false, isSelfReferral: false };
    }

    const defaultRate = await getNumber(env, 'DEFAULT_DISCOUNT_RATE');
    const rate = Number.isFinite(defaultRate) ? defaultRate : 0.10;
    return {
        discountRate: rate,
        commissionRate: rate,
        partnerId: partner.id,
        campaignCode: null,
        isCustom: false,
        isSelfReferral: String(partner.email || '').toLowerCase() === customerEmail,
    };
}

async function calculateShippingCents(env, country, weight) {
    let rule = await env.DB.prepare(`
        SELECT base_weight, base_price, extra_weight_unit, extra_price
        FROM shipping_rates WHERE country_code = ? AND is_active = 1 LIMIT 1
    `).bind(country).first();
    if (!rule) {
        rule = await env.DB.prepare(`
            SELECT base_weight, base_price, extra_weight_unit, extra_price
            FROM shipping_rates WHERE country_code = 'DEFAULT' AND is_active = 1 LIMIT 1
        `).first();
    }
    if (!rule) {
        const usFallback = await getNumber(env, 'US_FALLBACK_SHIPPING_CENTS');
        const intlFallback = await getNumber(env, 'INTL_FALLBACK_SHIPPING_CENTS');
        return country === 'US' ? (Number.isFinite(usFallback) ? usFallback : 4800) : (Number.isFinite(intlFallback) ? intlFallback : 7000);
    }

    let fee = Number(rule.base_price);
    if (weight > Number(rule.base_weight)) {
        const unit = Number(rule.extra_weight_unit);
        if (unit <= 0) throw new Error('Invalid shipping rate unit.');
        fee += Math.ceil((weight - Number(rule.base_weight)) / unit) * Number(rule.extra_price);
    }
    return Math.round(fee * 100);
}

async function authenticateCreditPartner(request, env) {
    const header = request.headers.get('Authorization');
    if (!header?.startsWith('Bearer ')) return null;
    if (!env.JWT_SECRET) throw new Error('Partner authentication is not configured.');
    const payload = await verifyToken(header.slice(7), env.JWT_SECRET);
    return payload?.partnerId ? Number(payload.partnerId) : null;
}

async function applyPartnerCredit(env, order, partnerId, requestedCents) {
    await env.DB.prepare(`DELETE FROM partner_deductions WHERE order_id = ?`).bind(order.order_number).run();
    if (!partnerId || requestedCents <= 0) return 0;

    await env.DB.prepare(`
        INSERT INTO partner_deductions (partner_id, order_id, amount, method, status, created_at)
        SELECT ?, ?, ?, 'Store Credit Offset', 'Applied', datetime('now')
        WHERE ? <= (
            SELECT MAX(0,
                COALESCE((SELECT ROUND(SUM(partner_commission_amount) * 100) FROM orders
                          WHERE partner_id = ? AND payment_status = 'Paid'), 0)
                - COALESCE((SELECT ROUND(SUM(amount) * 100) FROM partner_deductions
                            WHERE partner_id = ?), 0)
            )
        )
        ON CONFLICT(partner_id, order_id) DO UPDATE SET
            amount = excluded.amount, status = 'Applied', created_at = datetime('now')
    `).bind(partnerId, order.order_number, dollars(requestedCents), requestedCents, partnerId, partnerId).run();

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
        await ensurePaymentCartSchema(env);
        const body = await request.json();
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
        for (const result of [name, email, phone, country, address, postal]) {
            if (!result.valid) return appendCartCookie(errorResponse(result.error, 400), session.setCookie);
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

        const promo = await getPromotion(env, sanitizePromoCode(body.promoCode), email.value);
        const baseSubtotalCents = cartItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
        const discountCents = Math.round(baseSubtotalCents * promo.discountRate);
        const subtotalCents = baseSubtotalCents - discountCents;
        const totalWeight = Number(cartItems.reduce((sum, item) => sum + item.unitWeight * item.quantity, 0).toFixed(2));
        const shippingCents = await calculateShippingCents(env, country.value, totalWeight);
        const beforeCreditCents = subtotalCents + shippingCents;
        const commissionCents = promo.isSelfReferral ? 0 : Math.round(subtotalCents * promo.commissionRate);

        let creditPartnerId = null;
        if (body.useCredit) {
            creditPartnerId = await authenticateCreditPartner(request, env);
            if (!creditPartnerId) return appendCartCookie(errorResponse('Partner authentication is required to use credit.', 401), session.setCookie);
        }

        const orderNumber = activeOrder?.order_number || `PM-${generateUUID().slice(0, 12).toUpperCase()}`;
        if (!activeOrder) {
            await env.DB.prepare(`
                INSERT OR IGNORE INTO orders (
                    order_number, customer_name, customer_email, customer_phone,
                    shipping_country, shipping_address, postal_code, total_weight,
                    subtotal, shipping_fee, credit_offset, final_total,
                    partner_commission_amount, referrer_code, partner_id,
                    payment_status, order_status, fulfillment_status,
                    session_id, checkout_attempt_id, payment_method, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?,
                          'Pending', 'Pending', 'Unfulfilled', ?, ?, ?, datetime('now'), datetime('now'))
            `).bind(
                orderNumber, name.value, email.value, phone.value,
                country.value, address.value, postal.value, totalWeight,
                dollars(subtotalCents), dollars(shippingCents), dollars(beforeCreditCents),
                dollars(commissionCents), promo.campaignCode, promo.partnerId,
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
                    total_weight = ?, subtotal = ?, shipping_fee = ?, credit_offset = 0,
                    final_total = ?, partner_commission_amount = ?, referrer_code = ?, partner_id = ?,
                    payment_status = 'Pending', fulfillment_status = 'Unfulfilled',
                    checkout_attempt_id = ?, pay_link = NULL, payment_id = NULL,
                    payment_access_token_hash = NULL, updated_at = datetime('now')
                WHERE id = ? AND order_status = 'Pending'
            `).bind(
                name.value, email.value, phone.value, country.value, address.value, postal.value,
                totalWeight, dollars(subtotalCents), dollars(shippingCents), dollars(beforeCreditCents),
                dollars(commissionCents), promo.campaignCode, promo.partnerId,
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
        if (!activeOrder && promo.isCustom && promo.campaignCode) {
            statements.push(env.DB.prepare(`
                UPDATE partner_codes SET usage_count = usage_count + 1
                WHERE campaign_code = ? AND (usage_limit IS NULL OR usage_count < usage_limit)
            `).bind(promo.campaignCode));
        }
        await env.DB.batch(statements);

        const requestedCreditCents = body.useCredit ? beforeCreditCents : 0;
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
            await env.DB.batch([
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
            ]);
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
        })), session.setCookie);
    } catch (err) {
        console.error(JSON.stringify({ event: 'checkout_failed', error: err.message, stack: err.stack }));
        return errorResponse('An unexpected error occurred. Please try again.', 500);
    }
}
