/**
 * Admin CRUD for regional partners (display data + internal contact fields).
 * Public API never exposes the contact fields.
 *
 * GET  /api/admin/regional-partners            - list all
 * POST /api/admin/regional-partners            - action: create | update | toggle | delete
 */
import { jsonResponse, errorResponse } from '../../_utils/response.js';
import { mapLocations } from '../../../src/data/mapLocations.js';
import feedback from '../../../src/data/feedback.js';
import { authenticateAdmin } from '../../_utils/admin-auth.js';

export async function onRequestGet({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const rows = await env.DB.prepare(`
            SELECT id, name, title, code, country, region, avatar, description, caps_json,
                   email, linkedin, phone, languages, sort_order, is_active, record_type, show_on_map, feedback_id, created_at
            FROM regional_partners
            ORDER BY sort_order ASC, id ASC
        `).all();
        return jsonResponse({
            success: true,
            partners: (rows.results || []).map(p => ({ ...p, caps: JSON.parse(p.caps_json || '[]') })),
        }, 200, env);
    } catch (err) {
        console.error(`[ADMIN-REGIONAL-PARTNERS] GET Error: ${err.message}`, err.stack);
        return errorResponse('Failed to load regional partners.', 500, err.message, env);
    }
}

function cleanStr(v, max) {
    return String(v || '').trim().slice(0, max);
}

export async function onRequestPost({ request, env }) {
    try {
        const auth = await authenticateAdmin(request, env);
        if (!auth.authenticated) return errorResponse(auth.error, 401);

        const body = await request.json();
        const action = body.action; // create | update | toggle | delete

        if (action === 'create' || action === 'update') {
            const name = cleanStr(body.name, 150);
            const email = cleanStr(body.email, 200);
            if (!name) return errorResponse('Name is required.', 400);
            const code = cleanStr(body.code, 10).toUpperCase();
            const type = body.record_type ?? 'partner';
            const showOnMap = body.show_on_map !== false;
            const feedbackId = cleanStr(body.feedback_id, 100);
            if (!['partner', 'customer'].includes(type)) return errorResponse('记录类型无效。', 400);
            if (showOnMap && !Object.hasOwn(mapLocations, code)) return errorResponse('该国家代码还没有首页地图点位。', 400);
            if (feedbackId && !feedback.some(entry => entry.id === feedbackId)) return errorResponse('反馈文章编号无效。', 400);
            const capsJson = Array.isArray(body.caps) ? JSON.stringify(body.caps) : (body.caps_json || '[]');
            const payload = [
                name,
                cleanStr(body.title, 150),
                code,
                cleanStr(body.country, 80),
                cleanStr(body.region, 120),
                cleanStr(body.avatar, 300),
                cleanStr(body.description, 800),
                capsJson,
                email,
                cleanStr(body.linkedin, 300),
                cleanStr(body.phone, 30),
                cleanStr(body.languages, 200),
                Number.parseInt(body.sort_order, 10) || 0,
                body.is_active === false ? 0 : 1,
                type, showOnMap ? 1 : 0, feedbackId || null,
            ];
            if (action === 'create') {
                await env.DB.prepare(`
                    INSERT INTO regional_partners
                        (id, name, title, code, country, region, avatar, description, caps_json, email, linkedin, phone, languages, sort_order, is_active, record_type, show_on_map, feedback_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `).bind(crypto.randomUUID(), ...payload).run();
                return jsonResponse({ success: true, message: 'Partner created.' }, 200, env);
            }
            const id = cleanStr(body.id, 100);
            if (!id) return errorResponse('Partner id is required.', 400);
            await env.DB.prepare(`
                UPDATE regional_partners SET
                    name = ?, title = ?, code = ?, country = ?, region = ?, avatar = ?,
                    description = ?, caps_json = ?, email = ?, linkedin = ?, phone = ?, languages = ?,
                    sort_order = ?, is_active = ?, record_type = ?, show_on_map = ?, feedback_id = ?
                WHERE id = ?
            `).bind(...payload, id).run();
            return jsonResponse({ success: true, message: 'Partner updated.' }, 200, env);
        }

        const id = cleanStr(body.id, 100);
        if (!id) return errorResponse('Partner id is required.', 400);

        if (action === 'toggle') {
            await env.DB.prepare(`
                UPDATE regional_partners SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?
            `).bind(id).run();
            return jsonResponse({ success: true, message: 'Partner status toggled.' }, 200, env);
        }
        if (action === 'delete') {
            await env.DB.prepare(`DELETE FROM regional_partners WHERE id = ?`).bind(id).run();
            return jsonResponse({ success: true, message: 'Partner deleted.' }, 200, env);
        }

        return errorResponse('Unknown action.', 400);
    } catch (err) {
        console.error(`[ADMIN-REGIONAL-PARTNERS] POST Error: ${err.message}`, err.stack);
        return errorResponse('Failed to process partner.', 500, err.message, env);
    }
}
