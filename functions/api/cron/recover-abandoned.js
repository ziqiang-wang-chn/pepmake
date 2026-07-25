export async function scheduled(event, env, _ctx) {
    const now = new Date();
    const hour = now.getUTCHours();
    const TIERS = [
        { label: 'gentle',   delayMinutes: 15,   subject: 'Still deciding? Your peptide cart is saved' },
        { label: 'reminder', delayMinutes: 120,  subject: 'Your cart is waiting — complete your order' },
        { label: 'urgent',   delayMinutes: 1440, subject: 'Last chance: 5% off your pending peptide order' },
    ];

    for (const tier of TIERS) {
        const cutoff = new Date(now.getTime() - tier.delayMinutes * 60 * 1000).toISOString();
        const previousCutoff = tier.delayMinutes > 15
            ? new Date(now.getTime() - TIERS[TIERS.indexOf(tier) - 1].delayMinutes * 60 * 1000).toISOString()
            : new Date(0).toISOString();

        const condition = tier.label === 'gentle'
            ? 'a.recovery_sent_at IS NULL'
            : `(a.recovery_sent_at IS NULL OR a.recovery_sent_at < ?)`;

        const params = tier.label === 'gentle'
            ? [cutoff, previousCutoff]
            : [previousCutoff, cutoff, previousCutoff];

        const sql = `
            SELECT a.id, a.cart_session_id, a.email, a.customer_name,
                   a.recovery_token, a.email_hash,
                   (SELECT COUNT(*) FROM cart_items ci WHERE ci.cart_session_id = a.cart_session_id) AS item_count,
                   (SELECT p.name
                    FROM cart_items ci
                    JOIN product_specs ps ON ps.id = ci.spec_id
                    JOIN products p ON p.id = ps.product_id
                    WHERE ci.cart_session_id = a.cart_session_id
                    ORDER BY ci.created_at, ci.spec_id LIMIT 1) AS first_item_name
            FROM abandoned_checkouts a
            WHERE a.status IN ('pending', 'email_sent')
              AND a.email IS NOT NULL
              AND ${condition}
              AND a.updated_at < ?
              AND a.updated_at > ?
            LIMIT 20
        `;

        const records = await env.DB.prepare(sql).bind(...params).all();

        for (const r of records.results) {
            if (!Number(r.item_count)) continue;

            try {
                await sendRecoveryEmail(env, {
                    email: r.email,
                    name: r.customer_name || 'Researcher',
                    recoveryToken: r.recovery_token,
                    emailHash: r.email_hash,
                    itemCount: Number(r.item_count),
                    firstItemName: r.first_item_name || 'research products',
                    tier: tier.label,
                    discountCode: tier.label === 'urgent' ? 'RECOVER5' : null,
                });

                await env.DB.prepare(`
                    UPDATE abandoned_checkouts
                    SET recovery_sent_at = datetime('now'),
                        recovery_tier = ?,
                        status = 'email_sent'
                    WHERE id = ?
                `).bind(tier.label, r.id).run();
            } catch (e) {
                console.error(`[CRON] Failed email for ${r.email}: ${e.message}`);
            }
        }
    }

    // Daily cleanup at 03:00 UTC
    if (hour === 3) {
        await env.DB.prepare(`DELETE FROM carts WHERE updated_at < datetime('now', '-30 days') AND linked_partner_id IS NULL`).run();
        await env.DB.prepare(`DELETE FROM abandoned_checkouts WHERE updated_at < datetime('now', '-60 days') AND status IN ('expired', 'converted')`).run();
        await env.DB.prepare(`DELETE FROM cart_aliases WHERE created_at < datetime('now', '-180 days')`).run();
        await env.DB.prepare(`UPDATE abandoned_checkouts SET status = 'expired' WHERE status = 'pending' AND expires_at < datetime('now')`).run();
    }
}

async function sendRecoveryEmail(env, { email, name, recoveryToken, emailHash, itemCount, firstItemName, tier, discountCode }) {
    const recoveryUrl = `https://pepmake.pages.dev/checkout?resume=${encodeURIComponent(recoveryToken)}&v=${encodeURIComponent(emailHash)}`;

    const subjects = {
        gentle: 'Still deciding? Your peptide cart is saved',
        reminder: `Your ${firstItemName} cart is waiting — complete your order`,
        urgent: discountCode ? 'Last chance: 5% off your pending peptide order' : 'Your peptide cart expires soon',
    };

    const bodies = {
        gentle: `<p>Your cart with <strong>${itemCount} item(s)</strong> has been saved. Take your time — your items are reserved.</p>`,
        reminder: `<p>Researchers like you choose PEPMAKE for HPLC-verified purity. Your cart with <strong>${firstItemName}</strong> and ${itemCount - 1} other item(s) is still waiting.</p>`,
        urgent: `<p>Final reminder! Complete your order within 48 hours${discountCode ? ` and use code <strong>${discountCode}</strong> for 5% off` : ''}.</p>`,
    };

    await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: 'PEPMAKE <orders@pepmake.com>',
            to: email,
            subject: subjects[tier],
            html: `<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif">
                <h2 style="color:#0d9488">Hi ${name},</h2>
                ${bodies[tier]}
                <a href="${recoveryUrl}" style="display:inline-block;padding:14px 32px;background:#0d9488;color:#fff;text-decoration:none;border-radius:6px;font-weight:700;margin:16px 0">Complete Your Order →</a>
                <p style="color:#94a3b8;font-size:0.82rem;margin-top:24px">PEPMAKE — Research peptides. HPLC & MS verified. 99%+ purity.</p>
            </div>`,
        }),
    });
}
