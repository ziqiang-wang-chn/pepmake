/**
 * GET /api/email/preview?type=ORDER_CREATED | PAYMENT_RECEIVED | ORDER_SHIPPED | GENERAL
 * Live browser preview endpoint for Resend HTML email templates.
 *
 * Security: Only accessible with a valid debug token query param.
 * In production, set EMAIL_PREVIEW_TOKEN in Cloudflare secrets.
 */

import { generateUniversalEmailHtml } from '../../_utils/email.js';

// Whitelist of valid email template types
const VALID_TYPES = ['ORDER_CREATED', 'PAYMENT_RECEIVED', 'ORDER_SHIPPED', 'GENERAL'];

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);

    // ---- AUTHENTICATION ----
    const previewToken = env.EMAIL_PREVIEW_TOKEN;
    if (previewToken) {
        const providedToken = url.searchParams.get('token') || '';
        if (providedToken !== previewToken) {
            return new Response('Unauthorized', {
                status: 401,
                headers: {
                    'Content-Type': 'text/plain; charset=utf-8',
                    'X-Content-Type-Options': 'nosniff',
                },
            });
        }
    } else {
        // No token configured → block in production
        if (request.headers.get('CF-Pages')) {
            return new Response('Preview not available in production without EMAIL_PREVIEW_TOKEN', {
                status: 403,
                headers: {
                    'Content-Type': 'text/plain; charset=utf-8',
                    'X-Content-Type-Options': 'nosniff',
                },
            });
        }
    }

    // ---- INPUT VALIDATION (whitelist only) ----
    let type = (url.searchParams.get('type') || 'ORDER_CREATED').toUpperCase();
    if (!VALID_TYPES.includes(type)) {
        type = 'ORDER_CREATED';
    }

    // ---- TEMPLATE RENDERING ----
    const sampleOrder = {
        orderNumber: 'PM-909CB3C9',
        customerName: 'Dr. Alexander Vance',
        shippingCountry: 'United States',
        shippingAddress: '742 Evergreen Terrace, Suite 400, Springfield, OR',
        postalCode: '97477',
        subtotal: 180.00,
        shippingFee: 15.00,
        creditApplied: 0.00,
        finalTotal: 195.00
    };

    const sampleItems = [
        { name: 'Retatrutide (Triple GIP/GLP-1/GCGR)', specName: '10mg/vial x 10 vials', price: 144.00, quantity: 1 },
        { name: 'BPC-157 (Body Protection Compound)', specName: '5mg/vial x 10 vials', price: 36.00, quantity: 1 }
    ];

    const samplePayment = {
        trackId: 'OXA-8899112233',
        status: 'Paid',
        amount: 195.00
    };

    let title = 'Order Confirmation - Action Required';
    let subTitle = 'Your research compound order has been created. Please complete your payment.';
    let actionUrl = `${url.origin}/#/checkout?orderId=${sampleOrder.orderNumber}&action=pay`;
    let actionText = 'Pay Now via Crypto (OxaPay)';
    let contentBody = null;

    if (type === 'PAYMENT_RECEIVED') {
        title = `Payment Received - Order ${sampleOrder.orderNumber}`;
        subTitle = 'Thank you for your payment! We have verified your cryptocurrency payment and your order is now queued for dispatch.';
        actionUrl = null;
        actionText = null;
    } else if (type === 'ORDER_SHIPPED') {
        title = `Shipment Dispatched - Order ${sampleOrder.orderNumber}`;
        subTitle = 'Your parcel has been packed with cold-chain protection and handed to the courier.';
        actionUrl = 'https://www.fedex.com/fedextrack/?trknbr=774899120034';
        actionText = 'Track Courier Delivery (FedEx)';
        contentBody = '<p style="color:#10b981; font-weight:600;">Tracking Number: <strong>774899120034</strong> (FedEx Priority Express)</p>';
    } else if (type === 'GENERAL') {
        title = 'PEPMAKE Research Update & Announcement';
        subTitle = 'Important updates regarding analytical testing and new compound synthesis.';
        actionUrl = `${url.origin}/#/catalog`;
        actionText = 'Explore New Compounds';
        contentBody = `
            <p>Dear Valued Partner & Researcher,</p>
            <p>We have updated our latest <strong>Batch #202607 COA Purity Reports</strong> (HPLC >99.4% purity verified by 3rd-party ISO 17025 accredited labs).</p>
            <p>If you have any questions or require custom synthesis, feel free to reply directly to this email.</p>
        `;
    }

    const htmlContent = generateUniversalEmailHtml({
        type,
        title,
        subTitle,
        order: sampleOrder,
        items: sampleItems,
        payment: samplePayment,
        actionUrl,
        actionText,
        contentBody
    });

    // Preview toolbar for switching templates
    const previewToolbar = `
        <div style="background: #1e293b; color: #fff; padding: 10px 20px; font-family: sans-serif; font-size: 13px; border-bottom: 2px solid #10b981; display: flex; justify-content: space-between; align-items: center;">
            <div><strong>📬 Email Template Preview</strong></div>
            <div style="display: flex; gap: 8px;">
                ${VALID_TYPES.map(t =>
                    `<a href="?type=${t}${previewToken ? '&token=' + previewToken : ''}" style="color:${type === t ? '#10b981' : '#cbd5e1'}; font-weight:bold; text-decoration:none; padding:4px 8px; background:rgba(255,255,255,0.05); border-radius:4px;">${t}</a>`
                ).join('')}
            </div>
        </div>
    `;

    const finalHtml = htmlContent.replace('<body', previewToolbar + '<body');

    return new Response(finalHtml, {
        status: 200,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Cache-Control': 'no-store',
        },
    });
}
