/**
 * Cron job: Abandoned cart recovery.
 * Sends ONE recovery email at 15 minutes after cart abandonment.
 * Includes referral program pitch to incentivize purchase.
 */
import { sendEmail, abandonedCartEmail } from '../_utils/email.js';
import { getSiteUrl } from '../_utils/site-config.js';

export async function scheduled(event, env, _ctx) {
    const now = new Date();
    const cutoff = new Date(now.getTime() - 15 * 60 * 1000).toISOString();
    const hour = now.getUTCHours();
    const siteUrl = await getSiteUrl(env);

    const records = await env.DB.prepare(`
        SELECT a.id, a.cart_session_id, a.email, a.customer_name,
               a.recovery_token, a.email_hash,
               (SELECT COUNT(*) FROM cart_items ci WHERE ci.cart_session_id = a.cart_session_id) AS item_count
        FROM abandoned_checkouts a
        WHERE a.status = 'pending'
          AND a.email IS NOT NULL
          AND a.recovery_sent_at IS NULL
          AND a.updated_at < ?
        LIMIT 20
    `).bind(cutoff).all();

    for (const r of (records.results || [])) {
        if (!Number(r.item_count)) continue;
        try {
            const resumeUrl = `${siteUrl}/checkout?resume=${encodeURIComponent(r.recovery_token)}&v=${encodeURIComponent(r.email_hash)}`;
            const html = abandonedCartEmail(r.customer_name || 'Researcher', null, resumeUrl);

            await sendEmail({
                env,
                to: r.email,
                subject: 'Your PEPMAKE cart is waiting — unlock referral rewards',
                htmlText: html,
            });

            await env.DB.prepare(`
                UPDATE abandoned_checkouts
                SET recovery_sent_at = datetime('now'), recovery_tier = 'gentle', status = 'email_sent'
                WHERE id = ?
            `).bind(r.id).run();
        } catch (e) {
            console.error(`[CRON] Recovery email failed for ${r.email}: ${e.message}`);
        }
    }

    // Daily cleanup at 03:00 UTC
    if (hour === 3) {
        await env.DB.prepare(`
            DELETE FROM rate_limits WHERE window_start < unixepoch('now', '-2 days')
        `).run().catch(e => console.error('[CRON] rate_limits cleanup failed:', e.message));
        await env.DB.prepare(`DELETE FROM carts WHERE updated_at < datetime('now', '-30 days') AND linked_partner_id IS NULL`).run();
        await env.DB.prepare(`DELETE FROM abandoned_checkouts WHERE updated_at < datetime('now', '-60 days') AND status IN ('expired', 'converted')`).run();
        await env.DB.prepare(`DELETE FROM cart_aliases WHERE created_at < datetime('now', '-180 days')`).run();
        await env.DB.prepare(`UPDATE abandoned_checkouts SET status = 'expired' WHERE status = 'pending' AND expires_at < datetime('now')`).run();
    }
}
