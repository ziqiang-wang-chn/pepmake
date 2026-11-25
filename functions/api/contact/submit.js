/**
 * /api/contact/submit
 * Handles Contact page form submissions and saves messages to Cloudflare D1 database (contact_messages table).
 * Supports POST and OPTIONS methods.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { validateEmail } from '../../_utils/validation.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';
import { sendStaffNotification, staffContactNotifyHtml } from '../../_utils/email.js';

export async function onRequestOptions() {
    return new Response(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        }
    });
}

export async function onRequestPost(context) {
    return handleContactSubmit(context);
}

export async function onRequest(context) {
    if (context.request.method === 'OPTIONS') {
        return onRequestOptions();
    }
    return handleContactSubmit(context);
}

async function handleContactSubmit(context) {
    const { request, env } = context;
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'contact-submit', clientIp, 5, 600))) {
            return errorResponse('Too many messages. Please try again later.', 429);
        }

        let name = '';
        let email = '';
        let channel = 'email';
        let handle = '';
        let message = '';

        const contentType = request.headers.get('content-type') || '';

        if (contentType.includes('application/json')) {
            const body = await request.json();
            name = (body.name || '').toString().trim();
            email = (body.email || '').toString().trim();
            channel = (body.channel || 'email').toString().trim();
            handle = (body.handle || '').toString().trim();
            message = (body.message || '').toString().trim();
        } else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
            const formData = await request.formData();
            name = (formData.get('name') || '').toString().trim();
            email = (formData.get('email') || '').toString().trim();
            channel = (formData.get('channel') || 'email').toString().trim();
            handle = (formData.get('handle') || '').toString().trim();
            message = (formData.get('message') || '').toString().trim();
        } else {
            try {
                const body = await request.json();
                name = (body.name || '').toString().trim();
                email = (body.email || '').toString().trim();
                channel = (body.channel || 'email').toString().trim();
                handle = (body.handle || '').toString().trim();
                message = (body.message || '').toString().trim();
            } catch {
                // Ignore parse errors
            }
        }

        if (!name || !email || !message) {
            return errorResponse('Name, Email Address, and Message content are required.', 400);
        }

        const emailCheck = validateEmail(email);
        if (!emailCheck.valid) {
            return errorResponse('Invalid email address.', 400);
        }

        // Generate unique message ID
        const messageId = `MSG-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

        // Insert message record into D1 database
        await env.DB.prepare(`
            INSERT INTO contact_messages (message_id, name, email, channel, handle, message, status)
            VALUES (?, ?, ?, ?, ?, ?, 'unread')
        `).bind(messageId, name, email, channel, handle, message).run();

        // Alert the staff inbox (orders@pepmake.com) so the message is not missed.
        try {
            sendStaffNotification(
                context, env,
                `[PEPMAKE] New contact message ${messageId} — ${name}`,
                staffContactNotifyHtml({ message_id: messageId, name, email, channel, handle, message }),
            );
        } catch (mailErr) {
            console.error('Contact staff notification failed:', mailErr);
        }

        return jsonResponse({
            success: true,
            messageId,
            message: 'Your message has been saved to the database and routed to our support team.'
        });

    } catch (err) {
        console.error('Contact submission error:', err);
        return errorResponse('Internal server error while saving contact message. Please try again.', 500, err.message);
    }
}
