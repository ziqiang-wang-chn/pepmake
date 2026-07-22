/**
 * Shared Resend Email Utility & Universal HTML Email Template Engine
 * Handles order confirmation, payment receipt, shipping notifications, and general announcements.
 */

/**
 * Universal Resend Email Sender Function
 */
export async function sendEmail({ env, to, subject, htmlText }) {
    const apiKey = env.RESEND_API_KEY;
    const fromEmail = env.RESEND_FROM_EMAIL || 'PEPMAKE <orders@pepmake.com>';

    if (!apiKey) {
        console.warn('[RESEND] RESEND_API_KEY is not configured in environment. Email sending skipped.');
        return { success: false, skipped: true, reason: 'RESEND_API_KEY missing' };
    }

    try {
        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: fromEmail,
                to: Array.isArray(to) ? to : [to],
                subject,
                html: htmlText
            })
        });

        const data = await res.json();
        if (res.ok) {
            console.log(`[RESEND] Email sent to ${to} (ID: ${data.id})`);
            return { success: true, id: data.id };
        } else {
            // Don't log full response body — may contain sensitive data
            console.error(`[RESEND] Failed to send email to ${to} (status: ${res.status})`);
            return { success: false, error: `Resend API returned status ${res.status}` };
        }
    } catch (err) {
        console.error(`[RESEND] Transport error sending email to ${to}:`, err);
        return { success: false, error: err.message };
    }
}

/**
 * Universal HTML Email Template Generator
 * Produces a responsive, mobile-optimized, premium dark-mode styled HTML email.
 * 
 * @param {Object} options
 * @param {string} options.type - 'ORDER_CREATED' | 'PAYMENT_RECEIVED' | 'ORDER_SHIPPED' | 'GENERAL'
 * @param {string} options.title - Email Banner Title
 * @param {string} options.subTitle - Email Subtitle / Status Summary
 * @param {Object} [options.order] - Order metadata ({ orderNumber, customerName, shippingCountry, shippingAddress, finalTotal, subtotal, shippingFee, discount, payLink })
 * @param {Array} [options.items] - Ordered items array ([{ name, specName, price, quantity }])
 * @param {Object} [options.payment] - Payment info ({ trackId, status, amount, method })
 * @param {string} [options.actionUrl] - Primary CTA Button URL
 * @param {string} [options.actionText] - Primary CTA Button Text
 * @param {string} [options.contentBody] - Additional rich text HTML body for general notifications
 */
export function generateUniversalEmailHtml({
    type = 'ORDER_CREATED',
    title = 'Order Confirmation',
    subTitle = 'Thank you for your order with PEPMAKE',
    order = null,
    items = [],
    payment = null,
    actionUrl = null,
    actionText = null,
    contentBody = null
}) {
    const isOrderType = type === 'ORDER_CREATED' || type === 'PAYMENT_RECEIVED' || type === 'ORDER_SHIPPED';

    // Render Ordered Items Table Rows
    const itemsHtml = items.map(item => `
        <tr>
            <td style="padding: 12px 15px; border-bottom: 1px solid #1e293b; color: #f8fafc; font-size: 14px;">
                <strong style="color: #38bdf8;">${escapeHtml(item.name || item.product_name || 'Product')}</strong>
                <div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">Spec: ${escapeHtml(item.specName || item.specification || 'Standard')}</div>
            </td>
            <td style="padding: 12px 15px; border-bottom: 1px solid #1e293b; color: #cbd5e1; font-size: 14px; text-align: center;">
                x${item.quantity || 1}
            </td>
            <td style="padding: 12px 15px; border-bottom: 1px solid #1e293b; color: #10b981; font-size: 14px; text-align: right; font-weight: 600;">
                $${((item.price || item.unit_price || 0) * (item.quantity || 1)).toFixed(2)}
            </td>
        </tr>
    `).join('');

    // Primary CTA Button
    let ctaButtonHtml = '';
    if (actionUrl && actionText) {
        ctaButtonHtml = `
            <div style="text-align: center; margin: 30px 0 20px 0;">
                <a href="${actionUrl}" target="_blank" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);">
                    ${escapeHtml(actionText)} →
                </a>
            </div>
        `;
    }

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)} - PEPMAKE</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0; -webkit-font-smoothing: antialiased;">
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0b0f19; padding: 40px 10px;">
        <tr>
            <td align="center">
                <!-- Email Main Container -->
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 620px; background-color: #0f172a; border-radius: 12px; border: 1px solid #1e293b; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
                    
                    <!-- Header Bar -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px; border-bottom: 2px solid #10b981; text-align: center;">
                            <div style="font-size: 24px; font-weight: 800; tracking: 1px; color: #ffffff; margin-bottom: 5px;">
                                PEP<span style="color: #10b981;">MAKE</span>
                            </div>
                            <h1 style="color: #f8fafc; font-size: 20px; margin: 15px 0 5px 0; font-weight: 700;">${escapeHtml(title)}</h1>
                            <p style="color: #94a3b8; font-size: 13px; margin: 0;">${escapeHtml(subTitle)}</p>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 30px 25px;">
                            
                            ${contentBody ? `<div style="margin-bottom: 25px; line-height: 1.6; color: #cbd5e1; font-size: 14px;">${contentBody}</div>` : ''}

                            ${isOrderType && order ? `
                            <!-- Order Header Metadata -->
                            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #1e293b; border-radius: 8px; padding: 15px; margin-bottom: 25px;">
                                <tr>
                                    <td style="font-size: 13px; color: #94a3b8;">
                                        Order Number: <strong style="color: #f8fafc; font-size: 14px;">${escapeHtml(order.orderNumber)}</strong>
                                    </td>
                                    <td align="right" style="font-size: 13px; color: #94a3b8;">
                                        Country: <strong style="color: #cbd5e1;">${escapeHtml(order.shippingCountry || 'US')}</strong>
                                    </td>
                                </tr>
                                ${payment && payment.trackId ? `
                                <tr>
                                    <td colspan="2" style="font-size: 12px; color: #10b981; padding-top: 8px; border-top: 1px dashed #334155; margin-top: 8px;">
                                        ✔ Payment ID (Track ID): <strong>${escapeHtml(payment.trackId)}</strong>
                                    </td>
                                </tr>
                                ` : ''}
                            </table>
                            ` : ''}

                            ${isOrderType && items.length > 0 ? `
                            <!-- Order Items Table -->
                            <div style="font-size: 14px; font-weight: 700; color: #f8fafc; margin-bottom: 12px; border-left: 3px solid #10b981; padding-left: 10px;">
                                Items Summary
                            </div>
                            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; margin-bottom: 25px; background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
                                <thead>
                                    <tr style="background: #1e293b; color: #94a3b8; font-size: 12px; text-transform: uppercase;">
                                        <th style="padding: 10px 15px; text-align: left;">Product</th>
                                        <th style="padding: 10px 15px; text-align: center;">Qty</th>
                                        <th style="padding: 10px 15px; text-align: right;">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                </tbody>
                            </table>
                            ` : ''}

                            ${isOrderType && order ? `
                            <!-- Cost Totals Breakdown -->
                            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 25px; font-size: 14px; color: #cbd5e1;">
                                ${order.subtotal !== undefined ? `
                                <tr>
                                    <td style="padding: 4px 0; color: #94a3b8;">Subtotal:</td>
                                    <td align="right" style="padding: 4px 0;">$${parseFloat(order.subtotal).toFixed(2)}</td>
                                </tr>
                                ` : ''}
                                ${order.shippingFee !== undefined ? `
                                <tr>
                                    <td style="padding: 4px 0; color: #94a3b8;">Shipping Fee:</td>
                                    <td align="right" style="padding: 4px 0;">${order.shippingFee === 0 ? '<span style="color:#10b981;">FREE</span>' : `$${parseFloat(order.shippingFee).toFixed(2)}`}</td>
                                </tr>
                                ` : ''}
                                ${order.creditApplied ? `
                                <tr>
                                    <td style="padding: 4px 0; color: #10b981;">Store Credit Applied:</td>
                                    <td align="right" style="padding: 4px 0; color: #10b981;">-$${parseFloat(order.creditApplied).toFixed(2)}</td>
                                </tr>
                                ` : ''}
                                <tr style="border-top: 1px solid #1e293b; font-weight: bold; font-size: 16px; color: #ffffff;">
                                    <td style="padding: 12px 0 4px 0; color: #ffffff;">Final Total:</td>
                                    <td align="right" style="padding: 12px 0 4px 0; color: #10b981; font-size: 18px;">$${parseFloat(order.finalTotal || 0).toFixed(2)} USD</td>
                                </tr>
                            </table>
                            ` : ''}

                            ${ctaButtonHtml}

                            <!-- Shipping Address Card -->
                            ${isOrderType && order && order.shippingAddress ? `
                            <div style="background: #1e293b; padding: 15px; border-radius: 8px; font-size: 13px; color: #94a3b8; margin-top: 20px;">
                                <strong style="color: #cbd5e1; display: block; margin-bottom: 5px;">Shipping Destination:</strong>
                                ${escapeHtml(order.customerName || 'Customer')}<br>
                                ${escapeHtml(order.shippingAddress)}<br>
                                ${escapeHtml(order.shippingCountry || '')} (${escapeHtml(order.postalCode || '')})
                            </div>
                            ` : ''}

                        </td>
                    </tr>

                    <!-- Footer Section -->
                    <tr>
                        <td style="background-color: #090d16; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #1e293b;">
                            <p style="margin: 0 0 8px 0;">PEPMAKE Official Store</p>
                            <p style="margin: 0;">For assistance or order tracking inquiries, reply directly to this email or contact support.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
