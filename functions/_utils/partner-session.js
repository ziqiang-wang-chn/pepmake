/**
 * Partner session-token authentication.
 *
 * /api/partner/login issues an opaque `psk_...` token stored in partner_sessions.
 * Checkout previously validated the Authorization header as a JWT, which never
 * matched the session token the portal sends, so store credit could not be used.
 * Keep every partner-authenticated path on this one helper.
 */
export async function authenticatePartnerSession(env, request) {
    const header = request.headers.get('Authorization');
    if (!header || !header.startsWith('Bearer ')) return null;

    const token = header.slice(7).trim();
    if (!token.startsWith('psk_')) return null;

    const row = await env.DB.prepare(`
        SELECT ps.partner_id, p.status
        FROM partner_sessions ps
        JOIN partners p ON p.id = ps.partner_id
        WHERE ps.token = ? AND ps.expires_at > datetime('now')
        LIMIT 1
    `).bind(token).first();

    if (!row || row.status !== 'active') return null;
    return Number(row.partner_id);
}
