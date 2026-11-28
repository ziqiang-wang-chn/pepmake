/**
 * Resend Email Utility & Universal HTML Email Template Engine
 *
 * Template types:
 *   ORDER_CREATED     — New order, Pay Now button, resume-from-email
 *   PAYMENT_RECEIVED  — Payment confirmed, support contacts
 *   ORDER_SHIPPED     — Tracking number, 17Track link, support contacts
 *   ABANDONED_CART    — 15-min recovery, referral program pitch
 *   PARTNER_WELCOME   — Registration welcome, commission explainer
 *   STAFF_NOTIFY      — Internal staff notification on payment
 */

import { getConfig } from './site-config.js';
import { TELEGRAM_USERNAME, SUPPORT_EMAIL, MESSENGER_USERNAME } from '../../src/config/contactConfig.js';
import { getRandomWhatsAppNumber } from './whatsapp.js';

// ── Utils ────────────────────────────────────────────

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function trackingUrl(number, carrier) {
    return `https://t.17track.net/en#nums=${encodeURIComponent(number)}`;
}

const num = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};

const pick = (obj, camel, snake) =>
    (obj[camel] !== undefined && obj[camel] !== null) ? obj[camel] : obj[snake];

/**
 * Normalize a DB row (snake_case) or a hand-built object (camelCase) into the
 * single shape the template engine expects. Without this, calls that pass a raw
 * D1 row render empty order numbers and "$0.00" totals.
 */
export function normalizeOrder(order) {
    if (!order) return null;
    return {
        orderNumber: pick(order, 'orderNumber', 'order_number'),
        createdAt: pick(order, 'createdAt', 'created_at'),
        customerName: pick(order, 'customerName', 'customer_name'),
        subtotal: num(pick(order, 'subtotal', 'subtotal')),
        discount: num(pick(order, 'discount', 'discount')),
        shippingFee: num(pick(order, 'shippingFee', 'shipping_fee')),
        creditApplied: num(pick(order, 'creditApplied', 'credit_offset')),
        finalTotal: num(pick(order, 'finalTotal', 'final_total')),
        shippingAddress: pick(order, 'shippingAddress', 'shipping_address'),
        shippingCountry: pick(order, 'shippingCountry', 'shipping_country'),
        postalCode: pick(order, 'postalCode', 'postal_code'),
        trackingNumber: pick(order, 'trackingNumber', 'tracking_number'),
        carrier: pick(order, 'carrier', 'carrier'),
    };
}

// ── Send ─────────────────────────────────────────────

// Delivery log: every send (success, failure, skip) leaves one row so a missing
// confirmation email can be diagnosed after the fact, and failures are retried with
// backoff before they are reported. Without this, a Resend 5xx was a console line
// and the customer simply never got an order confirmation.
const EMAIL_LOG_DDL = `CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_email TEXT NOT NULL,
    subject TEXT,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    provider_id TEXT,
    error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`;

const RETRY_DELAYS_MS = [400, 1500];

async function logEmailDelivery(env, { to, subject, status, attempts, providerId, error }) {
    if (!env?.DB) return;
    try {
        await env.DB.prepare(EMAIL_LOG_DDL).run();
        await env.DB.prepare(
            `INSERT INTO email_log (to_email, subject, status, attempts, provider_id, error)
             VALUES (?, ?, ?, ?, ?, ?)`
        ).bind(
            (Array.isArray(to) ? to.join(',') : String(to || '')).slice(0, 500),
            String(subject || '').slice(0, 300),
            status,
            attempts,
            providerId || null,
            error ? String(error).slice(0, 500) : null,
        ).run();
    } catch (logError) {
        console.warn('[RESEND] email_log write failed:', logError.message);
    }
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export async function sendEmail({ env, to, subject, htmlText, replyTo }) {
    const apiKey = env.RESEND_API_KEY;
    const fromEmail = env.RESEND_FROM_EMAIL || await getConfig(env, 'RESEND_FROM_EMAIL');
    const replyToEmail = replyTo || env.SUPPORT_EMAIL || await getConfig(env, 'SUPPORT_EMAIL') || 'support@pepmake.com';
    const recipients = Array.isArray(to) ? to : [to];

    if (!apiKey) {
        console.warn('[RESEND] RESEND_API_KEY not configured. Email skipped.');
        await logEmailDelivery(env, { to: recipients, subject, status: 'skipped', attempts: 0, error: 'RESEND_API_KEY missing' });
        return { success: false, skipped: true, reason: 'RESEND_API_KEY missing' };
    }
    if (!fromEmail) {
        console.warn('[RESEND] RESEND_FROM_EMAIL not configured in env or site_config. Email skipped.');
        await logEmailDelivery(env, { to: recipients, subject, status: 'skipped', attempts: 0, error: 'RESEND_FROM_EMAIL missing' });
        return { success: false, skipped: true, reason: 'RESEND_FROM_EMAIL missing' };
    }

    const resendUrl = await getConfig(env, 'RESEND_API_URL') || 'https://api.resend.com/emails';
    let lastError = '';
    let attempts = 0;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
        attempts++;
        try {
            const res = await fetch(resendUrl, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    from: fromEmail,
                    to: recipients,
                    subject,
                    html: htmlText,
                    ...(replyToEmail ? { reply_to: replyToEmail } : {}),
                })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                console.log(`[RESEND] Sent to ${recipients.join(',')} (ID:${data.id}, attempts:${attempts})`);
                await logEmailDelivery(env, { to: recipients, subject, status: 'sent', attempts, providerId: data.id });
                return { success: true, id: data.id, attempts };
            }
            lastError = `Status ${res.status}${data?.message ? `: ${data.message}` : ''}`;
            console.error(`[RESEND] Failed attempt ${attempts} (${res.status})`);
            // 4xx other than rate limiting will not succeed on retry.
            const retryable = res.status === 429 || res.status >= 500;
            if (!retryable) break;
        } catch (err) {
            lastError = err.message;
            console.error(`[RESEND] Transport error on attempt ${attempts}:`, err.message);
        }
        if (attempt < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[attempt]);
    }

    console.error(`[RESEND] Giving up after ${attempts} attempt(s): ${lastError}`);
    await logEmailDelivery(env, { to: recipients, subject, status: 'failed', attempts, error: lastError });
    return { success: false, error: lastError, attempts };
}

export async function sendStaffNotification(ctx, env, subject, html) {
    const to = env.STAFF_NOTIFY_EMAIL
        || await getConfig(env, 'STAFF_NOTIFY_EMAIL')
        || env.RESEND_FROM_EMAIL
        || await getConfig(env, 'RESEND_FROM_EMAIL');
    if (!to) {
        console.warn('[RESEND] STAFF_NOTIFY_EMAIL not configured. Staff notification skipped.');
        return { success: false, skipped: true, reason: 'STAFF_NOTIFY_EMAIL missing' };
    }
    const promise = sendEmail({ env, to, subject, htmlText: html }).catch(e => console.error('[RESEND] Staff notify error:', e.message));
    if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(promise);
    }
    return promise;
}

// ── Template Engine ──────────────────────────────────

export function generateUniversalEmailHtml(opts = {}) {
    const type = opts.type || 'GENERAL';
    const title = opts.title || '';
    const subTitle = opts.subTitle || '';
    const siteUrl = opts.siteUrl || 'https://pepmake.com';
    const order = opts.order || null;
    const items = opts.items || [];
    const actionUrl = opts.actionUrl || null;
    const actionText = opts.actionText || null;
    const contentBody = opts.contentBody || null;
    const isOrder = ['ORDER_CREATED','PAYMENT_RECEIVED','ORDER_SHIPPED','ABANDONED_CART'].includes(type);
    const ord = normalizeOrder(order);

    // Items table
    const itemsHtml = items.map(it => `
        <tr>
            <td style="padding:12px 15px;border-bottom:1px solid #1e293b;color:#f8fafc;font-size:14px;">
                <strong style="color:#38bdf8;">${escapeHtml(it.name || it.product_name || 'Product')}</strong>
                <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${escapeHtml(it.specName || it.specification || 'Standard')}</div>
            </td>
            <td style="padding:12px 15px;border-bottom:1px solid #1e293b;color:#cbd5e1;font-size:14px;text-align:center;">x${it.quantity || 1}</td>
            <td style="padding:12px 15px;border-bottom:1px solid #1e293b;color:#10b981;font-size:14px;text-align:right;font-weight:600;">$${((it.price || it.unit_price || 0) * (it.quantity || 1)).toFixed(2)}</td>
        </tr>
    `).join('');

    // CTA button
    let cta = '';
    if (actionUrl && actionText) {
        cta = `<div style="text-align:center;margin:30px 0 20px 0;">
            <a href="${actionUrl}" target="_blank" style="background:linear-gradient(135deg,#10b981 0%,#059669 100%);color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:bold;font-size:15px;display:inline-block;box-shadow:0 4px 14px rgba(16,185,129,0.4);">${escapeHtml(actionText)} →</a>
        </div>`;
    }

    // Contact methods footer for order/shipping emails (WhatsApp / Telegram / Messenger)
    let supportFooter = '';
    if (['ORDER_CREATED','PAYMENT_RECEIVED','ORDER_SHIPPED'].includes(type)) {
        const waNumber = getRandomWhatsAppNumber();
        supportFooter = `
        <div style="background:#1e293b;padding:16px;border-radius:8px;font-size:13px;color:#94a3b8;margin-top:20px;text-align:center;">
            <strong style="color:#cbd5e1;display:block;margin-bottom:8px;">📞 Questions or want to pay another way? Contact us:</strong>
            <a href="https://wa.me/${waNumber}" target="_blank" style="color:#25D366;text-decoration:none;margin:0 10px;">💬 WhatsApp</a>
            <a href="https://t.me/${TELEGRAM_USERNAME}" target="_blank" style="color:#24A1DE;text-decoration:none;margin:0 10px;">💬 Telegram</a>
            <a href="https://m.me/${MESSENGER_USERNAME}" target="_blank" style="color:#0084FF;text-decoration:none;margin:0 10px;">💬 Messenger</a>
        </div>`;
    }

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#0b0f19;font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#e2e8f0;-webkit-font-smoothing:antialiased;">
<table width="100%" cellspacing="0" cellpadding="0" style="background:#0b0f19;padding:40px 10px;"><tr><td align="center">
<table width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#0f172a;border-radius:12px;border:1px solid #1e293b;overflow:hidden;box-shadow:0 10px 25px rgba(0,0,0,0.5);">

<tr><td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);padding:30px;border-bottom:2px solid #10b981;text-align:center;">
    <div style="font-size:24px;font-weight:800;color:#fff;margin-bottom:5px;">PEP<span style="color:#10b981;">MAKE</span></div>
    <h1 style="color:#f8fafc;font-size:20px;margin:15px 0 5px 0;font-weight:700;">${escapeHtml(title)}</h1>
    <p style="color:#94a3b8;font-size:13px;margin:0;">${escapeHtml(subTitle)}</p>
</td></tr>

<tr><td style="padding:30px 25px;">
    ${contentBody ? `<div style="margin-bottom:25px;line-height:1.6;color:#cbd5e1;font-size:14px;">${contentBody}</div>` : ''}

    ${isOrder && ord ? `
    <table width="100%" cellspacing="0" cellpadding="0" style="background:#1e293b;border-radius:8px;padding:15px;margin-bottom:25px;">
        <tr><td style="font-size:13px;color:#94a3b8;">Order: <strong style="color:#f8fafc;font-size:14px;">${escapeHtml(ord.orderNumber || '')}</strong></td>
            <td align="right" style="font-size:13px;color:#94a3b8;">${escapeHtml(ord.createdAt || '')}</td></tr>
        ${ord.customerName ? `<tr><td colspan="2" style="font-size:13px;color:#94a3b8;padding-top:4px;">Customer: <strong style="color:#f8fafc;">${escapeHtml(ord.customerName)}</strong></td></tr>` : ''}
    </table>` : ''}

    ${isOrder && items.length > 0 ? `
    <div style="font-size:14px;font-weight:700;color:#f8fafc;margin-bottom:12px;border-left:3px solid #10b981;padding-left:10px;">Items Summary</div>
    <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:25px;background:#0f172a;border:1px solid #1e293b;border-radius:8px;overflow:hidden;">
        <thead><tr style="background:#1e293b;color:#94a3b8;font-size:12px;text-transform:uppercase;">
            <th style="padding:10px 15px;text-align:left;">Product</th><th style="padding:10px 15px;text-align:center;">Qty</th><th style="padding:10px 15px;text-align:right;">Total</th>
        </tr></thead>
        <tbody>${itemsHtml}</tbody>
    </table>` : ''}

    ${isOrder && ord ? `
    <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:25px;font-size:14px;color:#cbd5e1;">
        ${ord.subtotal ? `<tr><td style="padding:4px 0;color:#94a3b8;">Subtotal:</td><td align="right">$${ord.subtotal.toFixed(2)}</td></tr>` : ''}
        ${ord.discount ? `<tr><td style="padding:4px 0;color:#f59e0b;">Discount:</td><td align="right" style="color:#f59e0b;">-$${ord.discount.toFixed(2)}</td></tr>` : ''}
        ${ord.shippingFee != null ? `<tr><td style="padding:4px 0;color:#94a3b8;">Shipping:</td><td align="right">${ord.shippingFee == 0 ? '<span style="color:#10b981;">FREE</span>' : '$'+ord.shippingFee.toFixed(2)}</td></tr>` : ''}
        ${ord.creditApplied > 0 ? `<tr><td style="padding:4px 0;color:#10b981;">Store Credit:</td><td align="right" style="color:#10b981;">-$${ord.creditApplied.toFixed(2)}</td></tr>` : ''}
        <tr style="border-top:1px solid #1e293b;font-weight:bold;font-size:16px;color:#fff;">
            <td style="padding:12px 0 4px 0;">Total:</td><td align="right" style="color:#10b981;font-size:18px;">$${ord.finalTotal.toFixed(2)} USD</td></tr>
    </table>` : ''}

    ${cta}

    ${['PAYMENT_RECEIVED'].includes(type) ? `
	    <div style="background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.2);padding:16px;border-radius:8px;margin-top:20px;text-align:center;">
	        <strong style="color:#10b981;font-size:14px;display:block;margin-bottom:6px;">🤝 Earn Rewards — Join the Partner Program</strong>
	        <p style="color:#94a3b8;font-size:13px;margin:0 0 12px 0;line-height:1.5;">Share your unique referral code and earn <strong style="color:#f59e0b;">up to 20% commission</strong> on every referred order. Your customers get discounts, you earn store credit.</p>
	        <a href="${siteUrl}/signup" target="_blank" style="display:inline-block;background:#10b981;color:#fff;text-decoration:none;padding:10px 24px;border-radius:6px;font-weight:700;font-size:14px;">Apply Now →</a>
	    </div>` : ''}

	    ${type === 'ORDER_SHIPPED' && ord && ord.trackingNumber ? `
    <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.3);padding:16px;border-radius:8px;text-align:center;margin-top:10px;">
        <strong style="color:#10b981;font-size:14px;">📦 Tracking: ${escapeHtml(ord.trackingNumber)}</strong>
        <div style="margin-top:6px;"><a href="${trackingUrl(ord.trackingNumber, ord.carrier)}" target="_blank" style="color:#38bdf8;font-size:13px;">Track on 17Track →</a></div>
    </div>` : ''}

    ${isOrder && ord && ord.shippingAddress ? `
    <div style="background:#1e293b;padding:15px;border-radius:8px;font-size:13px;color:#94a3b8;margin-top:20px;">
        <strong style="color:#cbd5e1;display:block;margin-bottom:5px;">Shipping to:</strong>
        ${escapeHtml(ord.customerName || '')}<br>${escapeHtml(ord.shippingAddress)}<br>${escapeHtml(ord.shippingCountry || '')} (${escapeHtml(ord.postalCode || '')})
    </div>` : ''}

    ${supportFooter}

</td></tr>

<tr><td style="background:#090d16;padding:20px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #1e293b;">
    <p style="margin:0 0 4px 0;">PEPMAKE — Premium Research Peptides</p>
    <p style="margin:0;">For assistance, reply to this email or contact support.</p>
</td></tr>

</table></td></tr></table></body></html>`;
}

// ── Convenience builders ─────────────────────────────

export function orderCreatedEmail(order, items, actionUrl, creditApplied = 0, payLink = null) {
    const isManual = order.payment_method && order.payment_method !== 'OxaPay';
    const manualNote = isManual ? `
        <div style="background:rgba(245,158,11,0.1);border-left:3px solid #f59e0b;padding:12px 15px;border-radius:6px;margin-bottom:16px;color:#f59e0b;font-size:13px;line-height:1.7;">
            ⚠️ <strong>Include your order number ${escapeHtml(order.order_number)}</strong> in the transfer reference/note so we can match your payment faster.<br>
            ❌ <strong>Do NOT</strong> mention any product names (peptide, Tirzepatide, BPC-157, etc.) in the transfer reference.
        </div>` : null;
    const cryptoPerk = isManual ? null : `
        <div style="background:rgba(16,185,129,0.08);border-left:3px solid #10b981;padding:12px 15px;border-radius:6px;margin-bottom:16px;color:#a7f3d0;font-size:13px;line-height:1.7;">
            ⚡ <strong>Crypto orders dispatch first</strong> for faster shipping.<br>
            🎁 Enjoy a <strong>free BAC/diluent accessory kit</strong> with your crypto order.
        </div>`;
    const contentBody = [manualNote, cryptoPerk].filter(Boolean).join('');

    return generateUniversalEmailHtml({
        type: 'ORDER_CREATED',
        title: `Order Confirmed — ${order.order_number}`,
        subTitle: order.payment_status === 'Paid'
            ? 'Your order is confirmed and is now being processed.'
            : 'Your order has been saved. Complete your payment anytime via the button below.',
        order: { ...order, discount: order.discount || 0, creditApplied },
        items,
        actionUrl,
        actionText: order.payment_status === 'Paid' ? 'View Order' : 'Pay Now via Crypto →',
        contentBody: contentBody || undefined,
    });
}

export function paymentReceivedEmail(order, items, siteUrl) {
    return generateUniversalEmailHtml({
        type: 'PAYMENT_RECEIVED',
        title: `Payment Confirmed — ${order.order_number}`,
        subTitle: 'Your payment has been verified. Your order is now queued for dispatch.',
        order,
        items,
        siteUrl,
    });
}

export function orderShippedEmail(order, items) {
    return generateUniversalEmailHtml({
        type: 'ORDER_SHIPPED',
        title: `Order Shipped — ${order.order_number}`,
        subTitle: 'Your parcel has been dispatched. Track it anytime via the link below.',
        order: { ...order, trackingNumber: order.tracking_number, carrier: order.carrier },
        items,
        actionUrl: trackingUrl(order.tracking_number, order.carrier),
        actionText: 'Track on 17Track →',
    });
}

export function abandonedCartEmail(customerName, orderNumber, resumeUrl) {
    return generateUniversalEmailHtml({
        type: 'ABANDONED_CART',
        title: 'Your Cart is Waiting',
        subTitle: `Hi ${escapeHtml(customerName || 'Researcher')}, your selections are still reserved.`,
        order: orderNumber ? { orderNumber, customerName } : null,
        contentBody: `
            <p style="line-height:1.7;">Complete your order now and you'll unlock access to our <strong>Partner Referral Program</strong> —
            earn <strong>up to 20% commission</strong> by sharing your unique referral code after your first purchase.</p>
            <p style="line-height:1.7;">Every order comes with HPLC-verified purity reports and discreet worldwide shipping.</p>
        `,
        actionUrl: resumeUrl,
        actionText: 'Complete My Order →',
    });
}

export function partnerWelcomeEmail(name, mainCode, discountRate, commissionRate) {
    const disc = Math.round(discountRate * 100);
    const comm = Math.round(commissionRate * 100);
    return generateUniversalEmailHtml({
        type: 'PARTNER_WELCOME',
        title: 'Welcome to the PEPMAKE Partner Program!',
        subTitle: `Hi ${escapeHtml(name)}, your partner account is now active.`,
        contentBody: `
            <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.3);padding:16px;border-radius:8px;margin-bottom:20px;text-align:center;">
                <div style="font-size:13px;color:#94a3b8;margin-bottom:4px;">Your Referral Code</div>
                <div style="font-family:monospace;font-size:22px;font-weight:800;color:#10b981;letter-spacing:2px;">${escapeHtml(mainCode)}</div>
            </div>
            <p style="line-height:1.7;"><strong>How it works:</strong></p>
            <ul style="padding-left:18px;line-height:1.8;color:#cbd5e1;">
                <li>Customers using your code get <strong style="color:#10b981;">${disc}% off</strong> their order</li>
                <li>You earn <strong style="color:#f59e0b;">${comm}% commission</strong> on every referred order</li>
                <li>Commission is credited as Store Credit — redeemable on future purchases</li>
                <li>Create custom campaign codes with different rates from your dashboard</li>
                <li>Track clicks, orders, and earnings in real-time</li>
            </ul>
            <p style="line-height:1.7;color:#94a3b8;">Share your code on social media, forums, or directly with colleagues. The more you share, the more you earn.</p>
        `,
        actionUrl: null,
        actionText: null,
    });
}

export function proofSubmittedEmail(order) {
    return generateUniversalEmailHtml({
        type: 'PAYMENT_RECEIVED',
        title: `Proof Received — ${order.order_number}`,
        subTitle: 'Your payment proof has been received. Our team will review and confirm your order shortly.',
        order: { orderNumber: order.order_number, customerName: order.customer_name, finalTotal: order.final_total },
        contentBody: `<p style="line-height:1.7;color:#cbd5e1;">We'll verify your payment and send a confirmation email once approved. This typically takes <strong>1-4 hours</strong> during business days.</p>
        <div style="background:rgba(245,158,11,0.1);border-left:3px solid #f59e0b;padding:12px 15px;border-radius:6px;margin-top:16px;color:#f59e0b;font-size:13px;">⚠️ <strong>Reminder:</strong> You may include your name and shipping address for order matching. Do <strong>NOT</strong> mention any product names (peptide, Tirzepatide, BPC-157, etc.).</div>`,
        items: [],
    });
}

export function staffProofNotifyHtml(order) {
    let itemsHtml = '';
    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#0b0f19;font-family:monospace;color:#f8fafc;">
<div style="max-width:500px;margin:20px auto;padding:20px;background:#0f172a;border:2px solid #f59e0b;border-radius:8px;">
    <h2 style="color:#f59e0b;margin:0 0 16px 0;">🔔 Manual Confirmation Needed</h2>
    <table style="width:100%;color:#cbd5e1;font-size:13px;">
        <tr><td style="padding:4px 0;color:#64748b;">Order:</td><td style="color:#f8fafc;font-weight:bold;">${escapeHtml(order.order_number)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Customer:</td><td>${escapeHtml(order.customer_name || '')}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Email:</td><td>${escapeHtml(order.customer_email || '')}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Total:</td><td style="color:#10b981;font-weight:bold;font-size:16px;">$${parseFloat(order.final_total || 0).toFixed(2)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Method:</td><td><span style="background:#1e293b;padding:2px 8px;border-radius:4px;">${escapeHtml(order.payment_method || 'Manual')}</span></td></tr>
        ${order.transfer_amount ? `<tr><td style="padding:4px 0;color:#64748b;">Transfer Amount:</td><td style="color:#f8fafc;font-weight:bold;">$${parseFloat(order.transfer_amount).toFixed(2)}</td></tr>` : ''}
        ${order.transaction_ref ? `<tr><td style="padding:4px 0;color:#64748b;">Transaction Ref:</td><td style="color:#f8fafc;">${escapeHtml(order.transaction_ref)}</td></tr>` : ''}
        ${order.payment_proof_url ? `<tr><td style="padding:4px 0;color:#64748b;">Proof:</td><td><a href="${escapeHtml(order.payment_proof_url)}" style="color:#38bdf8;">View Proof →</a></td></tr>` : ''}
        ${order.payment_proof_note ? `<tr><td style="padding:4px 0;color:#64748b;">Note:</td><td>${escapeHtml(order.payment_proof_note)}</td></tr>` : ''}
    </table>
    <p style="margin-top:16px;font-size:12px;color:#64748b;">→ Go to <a href="#" style="color:#38bdf8;">Admin Dashboard</a> to confirm or reject.</p>
</div></body></html>`;
}

export function manualApprovedEmail(order, note) {
    const noteHtml = note ? `
        <div style="background:rgba(16,185,129,0.08);border-left:3px solid #10b981;padding:12px 15px;border-radius:6px;margin-top:12px;color:#cbd5e1;font-size:13px;line-height:1.6;">
            <strong style="color:#10b981;">📝 Staff Note:</strong><br>${escapeHtml(note)}
        </div>` : '';
    return generateUniversalEmailHtml({
        type: 'PAYMENT_RECEIVED',
        title: `Order Confirmed — ${order.order_number}`,
        subTitle: 'Your payment has been verified manually. Your order is now being prepared for dispatch.',
        order: { orderNumber: order.order_number, customerName: order.customer_name, finalTotal: order.final_total, shippingCountry: order.shipping_country, shippingAddress: order.shipping_address, postalCode: order.postal_code },
        contentBody: `<p style="line-height:1.7;color:#cbd5e1;">Your order is now in the <strong style="color:#10b981;">processing queue</strong>. You will receive a tracking number once it ships.</p>${noteHtml}`,
        items: [],
    });
}

export function manualRejectedEmail(order, reason) {
    return generateUniversalEmailHtml({
        type: 'GENERAL',
        title: `Order Update — ${order.order_number}`,
        subTitle: 'Your payment could not be verified. Please review the feedback below.',
        order: { orderNumber: order.order_number, customerName: order.customer_name, finalTotal: order.final_total },
        contentBody: `<div style="background:rgba(239,68,68,0.1);border-left:3px solid #ef4444;padding:14px 16px;border-radius:6px;margin-bottom:16px;color:#fca5a5;font-size:14px;">
            <strong>Staff Feedback:</strong><br>${escapeHtml(reason || 'Please contact support for more information.')}</div>
            <p style="line-height:1.7;color:#cbd5e1;">You may place a <strong style="color:#38bdf8;">new order</strong> with an alternative payment method. Any payment already sent will be <strong style="color:#10b981;">refunded to your original payment account</strong>. If you paid via Wise or PayPal, the funds will be returned automatically — no action needed from your side.</p>`,
        items: [],
        actionUrl: null,
        actionText: null,
    });
}

export function staffNotifyPaymentHtml(order, items) {
    let itemsHtml = (items || []).map(i =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #1e293b;">${escapeHtml(i.name || i.product_name)}</td><td style="padding:6px 10px;border-bottom:1px solid #1e293b;">${escapeHtml(i.specName || '')}</td><td style="padding:6px 10px;border-bottom:1px solid #1e293b;">x${i.quantity || 1}</td><td style="padding:6px 10px;border-bottom:1px solid #1e293b;text-align:right;">$${((i.price || 0) * (i.quantity || 1)).toFixed(2)}</td></tr>`
    ).join('');

    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0b0f19;font-family:monospace;color:#10b981;">
<div style="max-width:500px;margin:20px auto;padding:20px;background:#0f172a;border:1px solid #1e293b;border-radius:8px;">
    <h2 style="color:#f8fafc;margin-top:0;">💰 Payment Received</h2>
    <table style="width:100%;color:#cbd5e1;font-size:13px;">
        <tr><td style="padding:4px 0;color:#64748b;">Order:</td><td style="color:#f8fafc;font-weight:bold;">${escapeHtml(order.order_number)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Customer:</td><td>${escapeHtml(order.customer_name || '')}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Email:</td><td>${escapeHtml(order.customer_email || '')}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Total:</td><td style="color:#10b981;font-weight:bold;font-size:16px;">$${parseFloat(order.final_total || 0).toFixed(2)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Country:</td><td>${escapeHtml(order.shipping_country || '')}</td></tr>
    </table>
    ${itemsHtml ? `<table style="width:100%;margin-top:12px;border-collapse:collapse;color:#cbd5e1;font-size:12px;">${itemsHtml}</table>` : ''}
    <p style="margin-top:16px;font-size:12px;color:#64748b;">→ Process this order in <a href="#" style="color:#38bdf8;">Admin Dashboard</a></p>
</div></body></html>`;
}

/**
 * Sent to a regional partner (company alias inbox) after a staff member
 * confirms a partner contact request. Contains only the customer's details.
 */

// ── Staff alert builders ─────────────────────────────

function staffShell(accent, title, bodyHtml, footer = '→ Open the Admin Dashboard to review.') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0b0f19;font-family:'Segoe UI',Arial,sans-serif;color:#e2e8f0;">
<div style="max-width:560px;margin:24px auto;padding:24px;background:#0f172a;border:1px solid #1e293b;border-left:4px solid ${accent};border-radius:12px;">
    <div style="font-size:20px;font-weight:800;color:#fff;margin-bottom:6px;">PEP<span style="color:#10b981;">MAKE</span> <span style="font-size:13px;font-weight:600;color:#64748b;">· staff alert</span></div>
    <h2 style="color:#f8fafc;font-size:17px;margin:0 0 16px 0;">${escapeHtml(title)}</h2>
    ${bodyHtml}
    <p style="margin-top:18px;font-size:12px;color:#64748b;">${footer}</p>
</div></body></html>`;
}

function staffRows(rows) {
    return `<table style="width:100%;color:#cbd5e1;font-size:13px;line-height:1.7;">${rows
        .filter(r => r && r[1] !== undefined && r[1] !== null && r[1] !== '')
        .map(r => `<tr><td style="padding:3px 0;color:#64748b;width:130px;vertical-align:top;">${escapeHtml(r[0])}</td><td style="color:#f8fafc;word-break:break-word;">${r[2] ? r[2] : escapeHtml(String(r[1]))}</td></tr>`)
        .join('')}</table>`;
}

/** New contact-form message. */
export function staffContactNotifyHtml(msg) {
    const body = staffRows([
        ['Message ID', msg.message_id || msg.messageId],
        ['Name', msg.name],
        ['Email', msg.email, `<a href="mailto:${escapeHtml(msg.email || '')}" style="color:#38bdf8;">${escapeHtml(msg.email || '')}</a>`],
        ['Preferred channel', msg.channel || 'email'],
        ['Handle', msg.handle || '—'],
        ['Received', msg.created_at || msg.createdAt || new Date().toISOString()],
    ]) + `<div style="margin-top:14px;padding:14px;background:#1e293b;border-radius:8px;color:#e2e8f0;font-size:14px;line-height:1.7;white-space:pre-wrap;">${escapeHtml(msg.message || '')}</div>`;
    return staffShell('#10b981', '📬 New Contact Form Message', body, '→ The message is stored in contact_messages and visible in Admin → Messages.');
}

/** New custom synthesis inquiry (with optional uploaded file). */
export function staffCustomInquiryNotifyHtml(inq) {
    const body = staffRows([
        ['Inquiry ID', inq.inquiry_id || inq.inquiryId],
        ['Name', inq.name],
        ['Email', inq.email, `<a href="mailto:${escapeHtml(inq.email || '')}" style="color:#38bdf8;">${escapeHtml(inq.email || '')}</a>`],
        ['Received', inq.created_at || inq.createdAt || new Date().toISOString()],
        ['Attachment', inq.file_name || 'None', inq.file_url ? `<a href="${escapeHtml(inq.file_url)}" style="color:#38bdf8;">${escapeHtml(inq.file_name || 'View file')} →</a>` : null],
    ]) + `<div style="margin-top:14px;padding:14px;background:#1e293b;border-radius:8px;color:#e2e8f0;font-size:14px;line-height:1.7;white-space:pre-wrap;">${escapeHtml(inq.specifications || '')}</div>`;
    return staffShell('#38bdf8', '🧪 New Custom Synthesis Inquiry', body, '→ The inquiry is stored in custom_inquiries and visible in Admin → Messages.');
}

/** New order placed (created), regardless of payment state. */
export function staffNewOrderNotifyHtml(order, items, note) {
    const ord = normalizeOrder(order) || {};
    const itemsHtml = (items || []).map(i => {
        const price = Number(i.price ?? i.unit_price ?? 0) || 0;
        const qty = Number(i.quantity || 1) || 1;
        return `<tr><td style="padding:6px 8px;border-bottom:1px solid #1e293b;">${escapeHtml(i.name || i.product_name || 'Product')}</td><td style="padding:6px 8px;border-bottom:1px solid #1e293b;color:#94a3b8;">${escapeHtml(i.specName || i.specification || '')}</td><td style="padding:6px 8px;border-bottom:1px solid #1e293b;text-align:center;">x${qty}</td><td style="padding:6px 8px;border-bottom:1px solid #1e293b;text-align:right;">$${(price * qty).toFixed(2)}</td></tr>`;
    }).join('');
    const body = staffRows([
        ['Order', ord.orderNumber, `<strong>${escapeHtml(ord.orderNumber || '')}</strong>`],
        ['Status', (order.payment_status || 'Pending') + ' / ' + (order.order_status || 'Pending')],
        ['Customer', ord.customerName],
        ['Email', order.customer_email, `<a href="mailto:${escapeHtml(order.customer_email || '')}" style="color:#38bdf8;">${escapeHtml(order.customer_email || '')}</a>`],
        ['Phone', order.customer_phone],
        ['Ship to', [ord.shippingAddress, ord.shippingCountry, ord.postalCode].filter(Boolean).join(', ')],
        ['Subtotal', `$${(ord.subtotal || 0).toFixed(2)}`],
        ['Shipping', `$${(ord.shippingFee || 0).toFixed(2)}`],
        ['Store credit', ord.creditApplied > 0 ? `-$${ord.creditApplied.toFixed(2)}` : null],
        ['Total', `<strong style="color:#10b981;font-size:15px;">$${(ord.finalTotal || 0).toFixed(2)} USD</strong>`],
    ]) + (itemsHtml ? `<table style="width:100%;margin-top:12px;border-collapse:collapse;color:#cbd5e1;font-size:12px;">${itemsHtml}</table>` : '')
      + (order.pay_link || order.payLink ? `<p style="margin-top:12px;font-size:12px;"><a href="${escapeHtml(order.pay_link || order.payLink)}" style="color:#38bdf8;">Open OxaPay payment link →</a></p>` : '')
      + (note ? `<div style="margin-top:14px;padding:12px 14px;background:rgba(245,158,11,0.1);border-left:3px solid #f59e0b;border-radius:6px;color:#fbbf24;font-size:13px;line-height:1.6;">${escapeHtml(note)}</div>` : '');
    return staffShell('#10b981', '🧾 New Order Received', body);
}

export function partnerContactLeadEmail(partner, req) {
    const contactLabel = req.contact_type === 'whatsapp' ? 'WhatsApp' : 'Telegram';
    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0b0f19;font-family:'Segoe UI',Arial,sans-serif;color:#e2e8f0;">
<div style="max-width:560px;margin:24px auto;padding:28px;background:#0f172a;border:1px solid #1e293b;border-radius:12px;">
    <div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:4px;">PEP<span style="color:#10b981;">MAKE</span></div>
    <p style="color:#94a3b8;font-size:13px;margin:0 0 18px 0;">New regional contact request — ${escapeHtml(partner.name)}</p>
    <table style="width:100%;color:#cbd5e1;font-size:14px;line-height:1.8;">
        <tr><td style="padding:6px 0;color:#64748b;width:120px;">Customer</td><td><strong style="color:#f8fafc;">${escapeHtml(req.customer_name)}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Email</td><td><a href="mailto:${escapeHtml(req.email)}" style="color:#38bdf8;">${escapeHtml(req.email)}</a></td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">${contactLabel}</td><td style="color:#f8fafc;">${escapeHtml(req.contact_value)}</td></tr>
        ${req.country ? `<tr><td style="padding:6px 0;color:#64748b;">Country</td><td>${escapeHtml(req.country)}</td></tr>` : ''}
        <tr><td style="padding:6px 0;color:#64748b;">Requirement</td><td style="color:#f8fafc;">${escapeHtml(req.requirement)}</td></tr>
    </table>
    <div style="margin-top:20px;padding:14px 16px;background:rgba(16,185,129,0.08);border-left:3px solid #10b981;border-radius:6px;font-size:13px;color:#94a3b8;line-height:1.7;">
        Please contact this customer within 1 business day. This inquiry was routed through the PEPMAKE platform.
    </div>
    <p style="margin-top:18px;font-size:12px;color:#64748b;">For laboratory research use only. Not for human or animal consumption.</p>
</div></body></html>`;
}
