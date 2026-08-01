/**
 * Admin endpoints for partner contact requests.
 * GET  /api/admin/partner-requests         - list (optional ?status=)
 * POST /api/admin/partner-requests         - action: confirm | close | note
 *
 * 'confirm' sends the partner notification email (server-side only) and marks
 * the request confirmed. The partner's email address never reaches the client.
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';
import { sendEmail, partnerContactLeadEmail } from '../../_utils/email.js';

export async function onRequestGet({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const url = new URL(request.url);
        const status = url.searchParams.get('status') || 'all';
        let rows;
        if (status !== 'all') {
            rows = await env.DB.prepare(`
                SELECT r.*, p.name AS partner_name, p.country AS partner_country, p.email AS partner_email
                FROM partner_contact_requests r
                JOIN regional_partners p ON p.id = r.partner_id
                WHERE r.status = ?
                ORDER BY r.created_at DESC, r.id DESC
                LIMIT 200
            `).bind(status).all();
        } else {
            rows = await env.DB.prepare(`
                SELECT r.*, p.name AS partner_name, p.country AS partner_country, p.email AS partner_email
                FROM partner_contact_requests r
                JOIN regional_partners p ON p.id = r.partner_id
                ORDER BY r.created_at DESC, r.id DESC
                LIMIT 200
            `).all();
        }
        return jsonResponse({ success: true, requests: rows.results || [] }, 200, env);
    } catch (err) {
        console.error(`[ADMIN-PARTNER-REQUESTS] GET Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load partner requests.', 500, err.message, env);
    }
}

export async function onRequestPost({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const body = await request.json();
        const id = Number.parseInt(body.id, 10);
        const action = body.action; // confirm | close | note
        if (!Number.isInteger(id) || id <= 0) return errorResponse('Request id is required.', 400);

        const reqRow = await env.DB.prepare(`
            SELECT r.*, p.name AS partner_name, p.email AS partner_email
            FROM partner_contact_requests r
            JOIN regional_partners p ON p.id = r.partner_id
            WHERE r.id = ? LIMIT 1
        `).bind(id).first();
        if (!reqRow) return errorResponse('Request not found.', 404);

        if (action === 'confirm') {
            if (reqRow.status === 'confirmed') {
                return errorResponse('This request is already confirmed.', 409);
            }
            if (!reqRow.partner_email) {
                return errorResponse('Partner has no notification email configured.', 400);
            }
            const html = partnerContactLeadEmail(
                { name: reqRow.partner_name },
                reqRow
            );
            const sendResult = await sendEmail({
                env,
                to: reqRow.partner_email,
                subject: `[PEPMAKE] New regional contact request - ${reqRow.customer_name}`,
                htmlText: html,
            });
            if (!sendResult.success) {
                return errorResponse('Email sending failed. Please check the partner email and retry.', 502);
            }
            await env.DB.prepare(`
                UPDATE partner_contact_requests
                SET status = 'confirmed', admin_note = COALESCE(?, admin_note), updated_at = datetime('now')
                WHERE id = ?
            `).bind(body.note ? String(body.note).trim().slice(0, 1000) : null, id).run();
            return jsonResponse({ success: true, message: 'Partner notified and request confirmed.' }, 200, env);
        }

        if (action === 'close') {
            await env.DB.prepare(`
                UPDATE partner_contact_requests
                SET status = 'closed', admin_note = COALESCE(?, admin_note), updated_at = datetime('now')
                WHERE id = ?
            `).bind(body.note ? String(body.note).trim().slice(0, 1000) : null, id).run();
            return jsonResponse({ success: true, message: 'Request closed.' }, 200, env);
        }

        if (action === 'note') {
            await env.DB.prepare(`
                UPDATE partner_contact_requests SET admin_note = ?, updated_at = datetime('now') WHERE id = ?
            `).bind(String(body.note || '').trim().slice(0, 1000), id).run();
            return jsonResponse({ success: true, message: 'Note saved.' }, 200, env);
        }

        return errorResponse('Unknown action.', 400);
    } catch (err) {
        console.error(`[ADMIN-PARTNER-REQUESTS] POST Error: ${err.message}`, err.stack);
        return errorResponse('Failed to process request.', 500, err.message, env);
    }
}
