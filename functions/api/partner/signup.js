/**
 * POST /api/partner/signup
 * Public self-service partner registration.
 * Body: { name, email, socialPlatform, socialHandle }
 * Auto-generates a referral code from email prefix + random digits.
 * Default rates: 5% customer discount, 5% partner commission.
 */
export async function onRequestPost({ request, env }) {
    try {
        const { name, email, socialPlatform, socialHandle } = await request.json();

        if (!name || !email) {
            return jsonResponse({ success: false, error: 'Name and email are required.' }, 400);
        }

        const emailTrimmed = email.trim().toLowerCase();

        // Check if email already registered
        const existing = await env.DB.prepare(
            `SELECT id FROM partners WHERE email = ? LIMIT 1`
        ).bind(emailTrimmed).first();

        if (existing) {
            return jsonResponse({ success: false, error: 'This email is already registered as a partner. Please log in instead.' }, 409);
        }

        // Auto-generate referral code from email prefix (e.g., john@example.com → JOHN) + 2 random digits
        const emailPrefix = emailTrimmed.split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        const randomSuffix = Math.floor(10 + Math.random() * 90); // 10-99
        const mainCode = `${emailPrefix}${randomSuffix}`;

        // Check for code collision
        const codeExists = await env.DB.prepare(
            `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
        ).bind(mainCode).first();

        if (codeExists) {
            // Retry with different suffix
            const fallbackSuffix = Math.floor(100 + Math.random() * 900);
            const fallbackCode = `${emailPrefix}${fallbackSuffix}`;
            const fallbackExists = await env.DB.prepare(
                `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
            ).bind(fallbackCode).first();
            if (fallbackExists) {
                return jsonResponse({ success: false, error: 'Could not generate a unique referral code. Please try again.' }, 500);
            }
            // Use fallback code
            await env.DB.prepare(
                `INSERT INTO partners (name, email, role, main_code, clicks_base, social_platform, social_handle)
                 VALUES (?, ?, ?, ?, 0, ?, ?)`
            ).bind(name.trim(), emailTrimmed, 'Affiliate', fallbackCode, socialPlatform || '', socialHandle || '').run();

            // Also create the default campaign code
            await env.DB.prepare(
                `INSERT INTO partner_codes (partner_id, campaign_code, campaign_name, customer_discount_rate, partner_commission_rate, validity_type)
                 SELECT id, ?, 'Default', 0.05, 0.05, 'permanent' FROM partners WHERE main_code = ?`
            ).bind(fallbackCode, fallbackCode).run();

            return jsonResponse({
                success: true,
                partnerName: name.trim(),
                mainCode: fallbackCode,
                discountRate: 0.05,
                commissionRate: 0.05,
            });
        }

        // Insert new partner
        await env.DB.prepare(
            `INSERT INTO partners (name, email, role, main_code, clicks_base, social_platform, social_handle)
             VALUES (?, ?, ?, ?, 0, ?, ?)`
        ).bind(name.trim(), emailTrimmed, 'Affiliate', mainCode, socialPlatform || '', socialHandle || '').run();

        // Create default campaign code (5% / 5%)
        await env.DB.prepare(
            `INSERT INTO partner_codes (partner_id, campaign_code, campaign_name, customer_discount_rate, partner_commission_rate, validity_type)
             SELECT id, ?, 'Default', 0.05, 0.05, 'permanent' FROM partners WHERE main_code = ?`
        ).bind(mainCode, mainCode).run();

        return jsonResponse({
            success: true,
            partnerName: name.trim(),
            mainCode,
            discountRate: 0.05,
            commissionRate: 0.05,
        });
    } catch (err) {
        return jsonResponse({ success: false, error: err.message }, 500);
    }
}

function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
        },
    });
}
