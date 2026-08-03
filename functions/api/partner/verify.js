/**
 * GET /api/partner/verify?token=...
 * Activates a partner account after email verification.
 * The token is single-use and expires after 24 hours.
 */
import { getSiteUrl } from '../../_utils/site-config.js';

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const token = (url.searchParams.get('token') || '').trim();
        if (!token || token.length < 16 || !/^[a-f0-9]{64}$/i.test(token)) {
            return Response.redirect(`${url.origin}/partner?verified=invalid`, 302);
        }

        const partner = await env.DB.prepare(
            `SELECT id, status FROM partners WHERE verification_token = ? LIMIT 1`
        ).bind(token).first();

        if (!partner) {
            return Response.redirect(`${url.origin}/partner?verified=invalid`, 302);
        }
        if (partner.status === 'active') {
            return Response.redirect(`${url.origin}/partner?verified=already`, 302);
        }

        const result = await env.DB.prepare(`
            UPDATE partners
            SET status = 'active', verified_at = datetime('now'), verification_token = NULL
            WHERE id = ? AND status = 'pending'
        `).bind(partner.id).run();

        if (!result.meta.changes) {
            return Response.redirect(`${url.origin}/partner?verified=invalid`, 302);
        }
        return Response.redirect(`${url.origin}/partner?verified=1`, 302);
    } catch (err) {
        console.error(`[PARTNER-VERIFY] Error: ${err.message}`);
        return Response.redirect(`${await getSiteUrl(env)}/partner?verified=error`, 302);
    }
}
