/**
 * POST /api/custom/submit
 * Handles custom synthesis inquiries and specification file uploads.
 * Stores inquiry metadata in D1 (custom_inquiries table) and specification files in R2.
 */

import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { getNumber } from '../../_utils/site-config.js';
import { validateEmail } from '../../_utils/validation.js';
import { checkRateLimit } from '../../_utils/rate-limit.js';
import { sendStaffNotification, staffCustomInquiryNotifyHtml } from '../../_utils/email.js';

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
    return handleCustomSubmit(context);
}

export async function onRequest(context) {
    if (context.request.method === 'OPTIONS') {
        return onRequestOptions();
    }
    return handleCustomSubmit(context);
}

async function handleCustomSubmit(context) {
    const { request, env } = context;
    try {
        const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'custom-submit', clientIp, 5, 600))) {
            return errorResponse('Too many inquiries. Please try again later.', 429);
        }

        // File size limit from site config
        const maxMb = await getNumber(env, 'MAX_FILE_UPLOAD_MB');
        const maxBytes = (Number.isFinite(maxMb) ? maxMb : 25) * 1024 * 1024;

        const contentType = request.headers.get('content-type') || '';
        let name = '';
        let email = '';
        let specifications = '';
        let fileName = null;
        let fileKey = null;
        let fileUrl = null;
        let fileSize = 0;

        if (contentType.includes('multipart/form-data')) {
            const formData = await request.formData();
            name = (formData.get('name') || '').toString().trim();
            email = (formData.get('email') || '').toString().trim();
            specifications = (formData.get('specifications') || '').toString().trim();
            
            const file = formData.get('file');
            if (file && typeof file === 'object' && file.name && file.size > 0) {
                if (file.size > maxBytes) {
                    return errorResponse(`File size exceeds the maximum allowed ${Math.round(maxBytes / 1024 / 1024)}MB.`, 400);
                }
                fileName = file.name;
                fileSize = file.size;
                
                // Sanitize file name for R2 storage key
                const sanitizedName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
                const timestamp = Date.now();
                fileKey = `custom-specs/${timestamp}_${sanitizedName}`;

                // Read file arrayBuffer and save to Cloudflare R2 bucket
                const arrayBuffer = await file.arrayBuffer();
                await env.BUCKET.put(fileKey, arrayBuffer, {
                    httpMetadata: {
                        // SECURITY: force binary download regardless of client MIME.
                        contentType: 'application/octet-stream',
                        contentDisposition: 'attachment'
                    },
                    customMetadata: {
                        originalName: fileName,
                        uploadedBy: email,
                        uploadedAt: new Date().toISOString()
                    }
                });

                fileUrl = `/r2/${fileKey}`;
            }
        } else {
            // Fallback for JSON body
            const body = await request.json();
            name = (body.name || '').trim();
            email = (body.email || '').trim();
            specifications = (body.specifications || '').trim();
        }

        if (!name || !email) {
            return errorResponse('Full Name and Email Address are required', 400);
        }

        const emailCheck = validateEmail(email);
        if (!emailCheck.valid) {
            return errorResponse('Invalid email address.', 400);
        }

        // Generate unique inquiry ID
        const inquiryId = `CUST-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

        // Insert into D1 database
        await env.DB.prepare(`
            INSERT INTO custom_inquiries (inquiry_id, name, email, specifications, file_name, file_key, file_url, file_size, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `).bind(inquiryId, name, email, specifications, fileName, fileKey, fileUrl, fileSize).run();

        // Alert the staff inbox (orders@pepmake.com) about the new inquiry.
        try {
            sendStaffNotification(
                context, env,
                `[PEPMAKE] New custom synthesis inquiry ${inquiryId} — ${name}`,
                staffCustomInquiryNotifyHtml({ inquiry_id: inquiryId, name, email, specifications, file_name: fileName, file_url: fileUrl }),
            );
        } catch (mailErr) {
            console.error('Custom inquiry staff notification failed:', mailErr);
        }

        return jsonResponse({
            success: true,
            inquiryId,
            message: 'Custom synthesis inquiry and specification file saved successfully.',
            fileUploaded: !!fileKey
        });

    } catch (err) {
        console.error('Custom inquiry submission error:', err);
        return errorResponse('Internal server error while saving custom inquiry. Please try again.', 500, err.message);
    }
}
