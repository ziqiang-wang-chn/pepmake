/**
 * POST /api/checkout/submit
 * Processes a checkout order, applies promo code logic, and saves to database.
 * 
 * Body: {
 *   customerName, customerEmail, customerPhone, shippingCountry, shippingAddress, postalCode,
 *   items: [{ id, spec_id, price, quantity, name, spec }],
 *   promoCode
 * }
 */
export async function onRequestPost({ request, env }) {
    try {
        const body = await request.json();
        const {
            customerName, customerEmail, customerPhone,
            shippingCountry, shippingAddress, postalCode,
            items, promoCode, partnerLoggedCode,
            useCredit, creditAmount
        } = body;

        if (!items || items.length === 0) {
            return jsonResponse({ success: false, error: 'Cart is empty.' }, 400);
        }

        // 1. Calculate base subtotal and weight
        let baseSubtotal = 0;
        let totalWeight = 0;

        for (const item of items) {
            baseSubtotal += (item.price * item.quantity);
            totalWeight += 0.1 * item.quantity;
        }

        // 2. Determine Shipping Fee (mock logic)
        let shippingFee = 25.0;
        if (shippingCountry === 'US') shippingFee = 15.0;
        if (baseSubtotal > 300) shippingFee = 0.0;

        // 3. Verify Promo Code & Calculate Discount/Commission
        let discountRate = 0;
        let commissionRate = 0;
        let partnerId = null;
        let campaignCode = null;
        let isCustomCode = false;

        if (promoCode) {
            const upperCode = promoCode.toUpperCase().trim();
            
            // Check partner_codes first
            const campaignData = await env.DB.prepare(`
                SELECT c.*, p.main_code 
                FROM partner_codes c
                JOIN partners p ON c.partner_id = p.id
                WHERE c.campaign_code = ?
                LIMIT 1
            `).bind(upperCode).first();

            if (campaignData) {
                // Validity checks
                let valid = true;
                if (campaignData.validity_type === 'time-bound' && campaignData.valid_until && new Date() > new Date(campaignData.valid_until)) {
                    valid = false;
                }
                if ((campaignData.validity_type === 'one-time' || campaignData.usage_limit) && campaignData.usage_count >= (campaignData.usage_limit || 1)) {
                    valid = false;
                }

                if (valid) {
                    discountRate = campaignData.customer_discount_rate;
                    commissionRate = campaignData.partner_commission_rate;
                    partnerId = campaignData.partner_id;
                    campaignCode = campaignData.campaign_code;
                    isCustomCode = true;
                }
            } else {
                // Check partners master code
                const masterPartner = await env.DB.prepare(`
                    SELECT id, main_code FROM partners WHERE main_code = ? LIMIT 1
                `).bind(upperCode).first();

                if (masterPartner) {
                    discountRate = 0.10;
                    commissionRate = 0.10;
                    partnerId = masterPartner.id;
                    campaignCode = masterPartner.main_code;
                }
            }
        }

        const discountAmount = baseSubtotal * discountRate;
        const subtotalAfterDiscount = baseSubtotal - discountAmount;
        const finalTotal = subtotalAfterDiscount + shippingFee;

        // Self-referral prevention: if the logged-in partner is using their own promo code,
        // apply the customer discount but set commission to 0 (no earning on own orders).
        let partnerCommissionAmount = 0;
        if (partnerId && partnerLoggedCode) {
            // Check if the partner placing the order is the owner of the promo code
            const codeOwner = await env.DB.prepare(
                `SELECT main_code FROM partners WHERE id = ? LIMIT 1`
            ).bind(partnerId).first();
            if (codeOwner && codeOwner.main_code !== partnerLoggedCode.toUpperCase().trim()) {
                // Different partner — commission applies normally
                partnerCommissionAmount = subtotalAfterDiscount * commissionRate;
            }
            // Same partner → commission stays 0 (self-referral blocked)
        } else if (partnerId) {
            // No logged-in partner — commission applies normally
            partnerCommissionAmount = subtotalAfterDiscount * commissionRate;
        }

        // 4. Generate Order Number first (needed for deduction reference)
        const orderNumber = `PM-${Date.now().toString().slice(-6)}${Math.floor(Math.random()*1000)}`;

        // 5. Handle partner credit offset — verify against D1, then record deduction
        let appliedCredit = 0;
        let creditDeducted = false;
        if (useCredit && creditAmount > 0 && partnerLoggedCode) {
            const partnerRecord = await env.DB.prepare(
                `SELECT id FROM partners WHERE main_code = ? LIMIT 1`
            ).bind(partnerLoggedCode.toUpperCase()).first();
            if (partnerRecord) {
                const earnedRes = await env.DB.prepare(
                    `SELECT COALESCE(SUM(partner_commission_amount), 0) as total_earned
                     FROM orders WHERE partner_id = ? AND payment_status IN ('Paid', 'Completed')`
                ).bind(partnerRecord.id).first();
                const deductedRes = await env.DB.prepare(
                    `SELECT COALESCE(SUM(amount), 0) as total_deducted
                     FROM partner_deductions WHERE partner_id = ?`
                ).bind(partnerRecord.id).first();
                const realBalance = (earnedRes.total_earned || 0) - (deductedRes.total_deducted || 0);
                appliedCredit = Math.min(creditAmount, Math.max(0, realBalance));
                if (appliedCredit > 0) {
                    await env.DB.prepare(
                        `INSERT INTO partner_deductions (partner_id, order_id, amount, method, status, created_at)
                         VALUES (?, ?, ?, 'Store Credit Offset', 'Applied', datetime('now'))`
                    ).bind(partnerRecord.id, orderNumber, appliedCredit).run();
                    creditDeducted = true;
                }
            }
        }

        // Apply credit to final total
        const finalTotalAfterCredit = Math.max(0, finalTotal - appliedCredit);

        // 6. Insert Order into D1
        const insertOrderQuery = `
            INSERT INTO orders (
                order_number, customer_name, customer_email, customer_phone,
                shipping_country, shipping_address, postal_code,
                total_weight, subtotal, shipping_fee, final_total,
                partner_commission_amount, referrer_code, partner_id,
                payment_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
        `;

        const orderResult = await env.DB.prepare(insertOrderQuery).bind(
            orderNumber, customerName, customerEmail, customerPhone,
            shippingCountry, shippingAddress, postalCode,
            totalWeight, subtotalAfterDiscount, shippingFee, finalTotalAfterCredit,
            partnerCommissionAmount, campaignCode, partnerId
        ).run();

        const orderId = orderResult.meta.last_row_id;

        // 6. Insert Order Items (skip full error handling for brevity in batch)
        for (const item of items) {
            await env.DB.prepare(`
                INSERT INTO order_items (order_id, spec_id, product_name, specification, unit_price, quantity)
                VALUES (?, ?, ?, ?, ?, ?)
            `).bind(orderId, item.spec_id || 0, item.name, item.spec || 'Standard', item.price, item.quantity).run();
        }

        // 7. Update usage count if it's a custom code
        if (isCustomCode && campaignCode) {
            await env.DB.prepare(`
                UPDATE partner_codes SET usage_count = usage_count + 1 WHERE campaign_code = ?
            `).bind(campaignCode).run();
        }

        return jsonResponse({
            success: true,
            orderNumber,
            finalTotal: finalTotalAfterCredit,
            creditApplied: appliedCredit,
            discountApplied: discountRate > 0,
            isSelfReferral: partnerId && partnerLoggedCode && partnerCommissionAmount === 0 && discountRate > 0,
            message: appliedCredit > 0
                ? `Order placed. $${appliedCredit.toFixed(2)} deducted from your store credit.`
                : 'Order placed successfully.'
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
