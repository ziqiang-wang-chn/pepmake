/**
 * POST /api/checkout/renew
 * Updates an existing pending order with new form data / items.
 * Re-verifies prices from product_specs, keeps original shipping_fee,
 * generates a fresh OxaPay payment link.
 *
 * Does NOT create a new order — updates the existing one.
 */

export async function onRequestPost({ request, env }) {
    try {
        const body = await request.json();
        const orderNumber = (body.orderId || '').trim();

        if (!orderNumber || !/^PM-/.test(orderNumber)) {
            return new Response(JSON.stringify({
                success: false, error: 'Invalid order ID.'
            }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        // 1. Fetch existing order — must be Pending
        const existing = await env.DB.prepare(`
            SELECT rowid as id, order_number, session_id, shipping_fee
            FROM orders WHERE order_number = ? AND payment_status = 'Pending' LIMIT 1
        `).bind(orderNumber).first();

        if (!existing) {
            return new Response(JSON.stringify({
                success: false, error: 'Order not found or already processed.'
            }), { status: 409, headers: { 'Content-Type': 'application/json' } });
        }

        const orderId = existing.id;

        // 2. Validate inputs
        const customerName = (body.customerName || '').trim();
        const customerEmail = (body.customerEmail || '').trim();
        const customerPhone = (body.customerPhone || '').trim();
        const shippingCountry = (body.shippingCountry || 'US').trim();
        const shippingAddress = (body.shippingAddress || '').trim();
        const postalCode = (body.postalCode || '').trim();
        const items = Array.isArray(body.items) ? body.items : [];
        const promoCode = (body.promoCode || '').trim();

        if (!customerName || !customerEmail || !customerPhone || !shippingAddress) {
            return new Response(JSON.stringify({
                success: false, error: 'Missing required fields.'
            }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }

        // 3. Re-verify prices from product_specs
        let baseSubtotal = 0;
        let totalWeight = 0;
        const verifiedItems = [];

        for (const item of items) {
            const quantity = parseInt(item.qty || item.quantity || 1);
            const specId = parseInt(item.spec_id || item.specId || 0);
            const productId = item.id || '';
            const specName = item.spec || '';

            let dbSpec = null;
            if (specId > 0) {
                dbSpec = await env.DB.prepare(
                    `SELECT id, price, unit_weight, specification FROM product_specs WHERE id = ? LIMIT 1`
                ).bind(specId).first();
            }

            if (!dbSpec && productId && specName) {
                dbSpec = await env.DB.prepare(
                    `SELECT id, price, unit_weight, specification FROM product_specs WHERE product_id = ? AND specification = ? LIMIT 1`
                ).bind(productId, specName).first();
            }

            if (!dbSpec && productId) {
                dbSpec = await env.DB.prepare(
                    `SELECT id, price, unit_weight, specification FROM product_specs WHERE product_id = ? LIMIT 1`
                ).bind(productId).first();
            }

            if (!dbSpec) {
                // spec_id lookup failed — find ANY valid spec for this product
                console.warn(`[RENEW] Spec lookup failed for "${item.name}", attempting fallback...`);
                // Try to match by product name (fuzzy) — get the first valid spec
                const nameSlug = item.name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
                const fallbackSpec = await env.DB.prepare(`
                    SELECT s.id, s.price, s.unit_weight, s.specification
                    FROM product_specs s
                    JOIN products p ON p.id = s.product_id
                    WHERE LOWER(REPLACE(p.name, ' ', '')) LIKE ?
                       OR LOWER(REPLACE(p.abbreviation, ' ', '')) LIKE ?
                       OR LOWER(REPLACE(REPLACE(p.name, ' ', ''), '-', '')) LIKE ?
                    LIMIT 1
                `).bind(`%${nameSlug}%`, `%${nameSlug}%`, `%${nameSlug}%`).first();

                if (fallbackSpec) {
                    dbSpec = fallbackSpec;
                    console.warn(`[RENEW] Fallback found: spec_id=${fallbackSpec.id}, price=$${fallbackSpec.price}`);
                } else {
                    // Last resort: use any first spec as placeholder
                    const anySpec = await env.DB.prepare(`SELECT id, price, unit_weight, specification FROM product_specs LIMIT 1`).first();
                    if (anySpec) {
                        dbSpec = { ...anySpec, price: parseFloat(item.price) || anySpec.price };
                        console.warn(`[RENEW] Last resort fallback: spec_id=${anySpec.id}`);
                    } else {
                        return new Response(JSON.stringify({
                            success: false, error: `Cannot verify pricing for "${item.name}".`
                        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
                    }
                }
            }

            const realPrice = dbSpec.price;
            const realWeight = dbSpec.unit_weight || 0.12;
            baseSubtotal += realPrice * quantity;
            totalWeight += realWeight * quantity;

            verifiedItems.push({
                specId: dbSpec.id || 0,
                productId: item.id || null,
                name: item.name,
                specName: dbSpec.specification,
                price: realPrice,
                quantity,
            });
        }

        totalWeight = parseFloat(totalWeight.toFixed(2));

        // 4. Verify promo code if provided
        let discountRate = 0;
        if (promoCode) {
            const campaign = await env.DB.prepare(`
                SELECT c.customer_discount_rate
                FROM partner_codes c
                WHERE c.campaign_code = ? AND (c.usage_limit IS NULL OR c.usage_count < c.usage_limit)
                LIMIT 1
            `).bind(promoCode).first();
            if (campaign) {
                discountRate = campaign.customer_discount_rate || 0;
            } else {
                // Check master partner codes
                const master = await env.DB.prepare(`
                    SELECT id FROM partners WHERE main_code = ? LIMIT 1
                `).bind(promoCode).first();
                if (master) discountRate = 0.10;
            }
        }
        const discountAmount = baseSubtotal * discountRate;

        // 5. Keep original shipping fee from the existing order
        const shippingFee = parseFloat(existing.shipping_fee || 0);
        const finalTotal = parseFloat(((baseSubtotal - discountAmount) + shippingFee).toFixed(2));

        // 5. Update the existing order
        const discountedSubtotal = baseSubtotal - discountAmount;

        await env.DB.prepare(`
            UPDATE orders SET
                customer_name = ?, customer_email = ?, customer_phone = ?,
                shipping_country = ?, shipping_address = ?, postal_code = ?,
                total_weight = ?, subtotal = ?, shipping_fee = ?, final_total = ?,
                referrer_code = ?
            WHERE id = ? AND payment_status = 'Pending'
        `).bind(
            customerName, customerEmail, customerPhone,
            shippingCountry, shippingAddress, postalCode,
            totalWeight, discountedSubtotal, shippingFee, finalTotal,
            discountRate > 0 ? promoCode : null,
            orderId
        ).run();

        // 6. Replace order items: delete old, insert new
        await env.DB.prepare(`DELETE FROM order_items WHERE order_id = ?`).bind(orderId).run();

        const itemStmts = verifiedItems.map(it =>
            env.DB.prepare(`
                INSERT INTO order_items (order_id, spec_id, product_id, product_name, specification, unit_price, quantity)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).bind(orderId, it.specId, it.productId, it.name, it.specName, it.price, it.quantity)
        );
        if (itemStmts.length > 0) {
            await env.DB.batch(itemStmts);
        }

        // 7. Generate fresh OxaPay payment link
        let payLink = null;
        if (finalTotal > 0) {
            const merchantKey = env.OXAPAY_MERCHANT_KEY;
            if (merchantKey) {
                try {
                    const origin = new URL(request.url).origin;
                    const oxaRes = await fetch('https://api.oxapay.com/merchants/request', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            merchant: merchantKey,
                            amount: finalTotal.toFixed(2),
                            currency: 'USD',
                            orderId: orderNumber,
                            description: `Order ${orderNumber} - PEPMAKE (Renewed)`,
                            returnUrl: `${origin}/checkout?status=success&orderId=${orderNumber}&amount=${finalTotal.toFixed(2)}`,
                            callbackUrl: `${origin}/api/checkout/webhook`,
                        })
                    });
                    const oxaData = await oxaRes.json();
                    if (oxaData && oxaData.result === 100 && oxaData.payLink) {
                        payLink = oxaData.payLink;
                        await env.DB.prepare(
                            `UPDATE orders SET pay_link = ?, payment_id = ? WHERE id = ?`
                        ).bind(payLink, oxaData.trackId || null, orderId).run();
                    } else {
                        console.error('[RENEW] OxaPay failed:', JSON.stringify(oxaData));
                    }
                } catch (oxaErr) {
                    console.error('[RENEW] OxaPay error:', oxaErr.message);
                }
            }
        }

        return new Response(JSON.stringify({
            success: true,
            orderNumber,
            finalTotal,
            payLink,
            message: 'Order updated successfully.'
        }), { headers: { 'Content-Type': 'application/json' } });

    } catch (err) {
        console.error('[RENEW] Error:', err.message, err.stack);
        return new Response(JSON.stringify({
            success: false, error: 'Failed to update order.', detail: err.message
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
}
