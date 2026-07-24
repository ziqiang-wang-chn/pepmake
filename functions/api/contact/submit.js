/**
 * /api/contact/submit
 * Handles Contact page form submissions and saves messages to Cloudflare D1 database (contact_messages table).
 * Supports POST and OPTIONS methods.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';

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

async function handleContactSubmit({ request, env }) {
    try {
        // Ensure D1 contact_messages table exists
        await env.DB.prepare(`
            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message_id TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                channel TEXT DEFAULT 'email',
                handle TEXT,
                message TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                status TEXT DEFAULT 'unread'
            )
        `).run();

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
            } catch (e) {
                // Ignore parse errors
            }
        }

        if (!name || !email || !message) {
            return errorResponse('Name, Email Address, and Message content are required.', 400);
        }

        // Generate unique message ID
        const randomSuffix = Math.floor(100000 + Math.random() * 900000);
        const messageId = `MSG-${randomSuffix}`;

        // Insert message record into D1 database
        await env.DB.prepare(`
            INSERT INTO contact_messages (message_id, name, email, channel, handle, message, status)
            VALUES (?, ?, ?, ?, ?, ?, 'unread')
        `).bind(messageId, name, email, channel, handle, message).run();

        return jsonResponse({
            success: true,
            messageId,
            message: 'Your message has been saved to the database and routed to our support team.'
        });

    } catch (err) {
        console.error('Contact submission error:', err);
        return errorResponse(err.message || 'Internal server error while saving contact message.', 500);
    }
}
