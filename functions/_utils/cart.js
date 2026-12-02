import { getCartSession, getLegacyCartSession } from './cart-session.js';
import { catalogById } from '../../src/data/catalogProducts.js';

function slugifyProductName(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/\+/g, ' plus ')
        .replace(/([a-z])(\d)/g, '$1-$2')
        .replace(/(\d)([a-z])/g, '$1-$2')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
}

function cartImageFor(productId) {
    const catalog = catalogById.get(productId);
    const code = catalog?.basicInfo?.variants?.[0]?.catalogCode;
    if (code) return `/r2/product/${code}-512.webp`;
    return `/r2/product/${productId}.webp`;
}

function toCartItem(row) {
    return {
        specId: row.spec_id,
        spec_id: row.spec_id,
        id: row.product_id,
        slug: slugifyProductName(row.product_name),
        name: row.product_name,
        spec: row.specification,
        price: Number(row.price),
        qty: Number(row.quantity),
        unitWeight: Number(row.unit_weight || 0.12),
        abbreviation: row.abbreviation || '',
        chemical: '',
        image: cartImageFor(row.product_id),
    };
}

export async function loadCart(env, sessionId) {
    const cart = await env.DB.prepare(`
        SELECT version, linked_partner_id, updated_at
        FROM carts WHERE session_id = ? LIMIT 1
    `).bind(sessionId).first();

    if (!cart) return { items: [], version: 0, linkedPartnerId: null, updatedAt: null };

    const itemResult = await env.DB.prepare(`
        SELECT ci.spec_id, ci.quantity, ps.product_id, ps.specification, ps.price,
               ps.unit_weight, p.name AS product_name, p.abbreviation
        FROM cart_items ci
        JOIN product_specs ps ON ps.id = ci.spec_id
        JOIN products p ON p.id = ps.product_id
        WHERE ci.cart_session_id = ?
        ORDER BY ci.created_at, ci.spec_id
    `).bind(sessionId).all();

    return {
        items: (itemResult.results || []).map(toCartItem),
        version: Number(cart.version || 0),
        linkedPartnerId: cart.linked_partner_id || null,
        updatedAt: cart.updated_at || null,
    };
}

export async function loadCheckoutCart(env, sessionId) {
    const result = await env.DB.prepare(`
        SELECT ci.spec_id, ci.quantity, ps.product_id, ps.specification, ps.price,
               ps.unit_weight, p.name AS product_name, p.abbreviation
        FROM cart_items ci
        JOIN product_specs ps ON ps.id = ci.spec_id
        JOIN products p ON p.id = ps.product_id
        WHERE ci.cart_session_id = ?
        ORDER BY ci.created_at, ci.spec_id
    `).bind(sessionId).all();

    return (result.results || []).map(row => ({
        specId: row.spec_id,
        productId: row.product_id,
        name: row.product_name,
        specName: row.specification,
        unitPriceCents: Math.round(Number(row.price) * 100),
        unitWeight: Number(row.unit_weight || 0.12),
        quantity: Number(row.quantity),
    }));
}

async function resolveSpecsBatch(env, items) {
    const specIds = new Set();
    const textSpecs = [];

    for (const item of items) {
        const specId = Number.parseInt(item?.specId ?? item?.spec_id ?? 0, 10);
        if (specId > 0) {
            specIds.add(specId);
        } else {
            const productId = String(item?.id || item?.productId || '').trim().toLowerCase();
            const spec = String(item?.spec || item?.specification || '').trim();
            if (productId && spec) {
                const normalized = `${productId}|${spec.replace(/\s+/g, '').toLowerCase()}`;
                textSpecs.push({ normalized, productId, spec, idx: textSpecs.length });
            }
        }
    }

    const specMap = new Map();

    // Batch 1: resolve all numeric specIds at once
    if (specIds.size > 0) {
        const ids = Array.from(specIds);
        const placeholders = ids.map(() => '?').join(',');
        const rows = await env.DB.prepare(
            `SELECT id, product_id FROM product_specs WHERE id IN (${placeholders})`
        ).bind(...ids).all();
        for (const row of (rows.results || [])) {
            specMap.set(row.id, row);
        }
    }

    // Batch 2: resolve text specs using specification_normalized index
    if (textSpecs.length > 0) {
        const normalizedList = textSpecs.map(t => t.normalized);
        const placeholders = normalizedList.map(() => '?').join(',');
        const rows = await env.DB.prepare(
            `SELECT id, product_id, specification_normalized FROM product_specs
             WHERE specification_normalized IN (${placeholders})`
        ).bind(...normalizedList).all();
        for (const row of (rows.results || [])) {
            specMap.set(row.id, row);
        }
    }

    return specMap;
}

export async function validateCartItems(env, items) {
    if (!Array.isArray(items) || items.length > 50) {
        return { valid: false, error: 'Cart must contain no more than 50 items.' };
    }

    // Validate quantities first
    for (const item of items) {
        const quantity = Number.parseInt(item?.qty ?? item?.quantity ?? 0, 10);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
            return { valid: false, error: 'Cart quantity must be between 1 and 999.' };
        }
    }

    // Batch-resolve all specs (2 queries max, regardless of item count)
    const specMap = await resolveSpecsBatch(env, items);

    const quantities = new Map();
    for (const item of items) {
        const specId = Number.parseInt(item?.specId ?? item?.spec_id ?? 0, 10);
        const quantity = Number.parseInt(item?.qty ?? item?.quantity ?? 0, 10);

        let resolved = null;
        if (specId > 0) {
            resolved = specMap.get(specId);
        } else {
            // Find by product_id + normalized spec
            for (const [, row] of specMap) {
                if (row.product_id && row.specification_normalized) {
                    const productId = String(item?.id || item?.productId || '').trim().toLowerCase();
                    const spec = String(item?.spec || item?.specification || '').trim();
                    const expected = `${productId}|${spec.replace(/\s+/g, '').toLowerCase()}`;
                    if (row.specification_normalized === expected) {
                        resolved = row;
                        break;
                    }
                }
            }
        }

        if (!resolved) return { valid: false, error: 'A cart item is no longer available.' };
        const nextQuantity = (quantities.get(resolved.id) || 0) + quantity;
        if (nextQuantity > 999) return { valid: false, error: 'Combined item quantity exceeds 999.' };
        quantities.set(resolved.id, nextQuantity);
    }

    return {
        valid: true,
        items: Array.from(quantities, ([specId, quantity]) => ({ specId, quantity })),
    };
}

export async function replaceCartItems(env, sessionId, items, expectedVersion) {
    const validated = await validateCartItems(env, items);
    if (!validated.valid) return validated;

    const mutationId = crypto.randomUUID();
    const current = await env.DB.prepare(
        `SELECT version FROM carts WHERE session_id = ? LIMIT 1`
    ).bind(sessionId).first();
    const version = Number(current?.version || 0);

    if (Number.isInteger(expectedVersion) && expectedVersion !== version) {
        return { valid: false, conflict: true, cart: await loadCart(env, sessionId) };
    }

    const statements = [
        env.DB.prepare(`
            UPDATE carts
            SET version = version + 1, mutation_id = ?, items_json = '[]', updated_at = datetime('now')
            WHERE session_id = ? AND version = ?
        `).bind(mutationId, sessionId, version),
        env.DB.prepare(`
            DELETE FROM cart_items
            WHERE cart_session_id = ?
              AND EXISTS (SELECT 1 FROM carts WHERE session_id = ? AND mutation_id = ?)
        `).bind(sessionId, sessionId, mutationId),
    ];

    for (const item of validated.items) {
        statements.push(env.DB.prepare(`
            INSERT INTO cart_items (cart_session_id, spec_id, quantity, created_at, updated_at)
            SELECT ?, ?, ?, datetime('now'), datetime('now')
            WHERE EXISTS (SELECT 1 FROM carts WHERE session_id = ? AND mutation_id = ?)
        `).bind(sessionId, item.specId, item.quantity, sessionId, mutationId));
    }

    const results = await env.DB.batch(statements);
    if (!results[0]?.meta?.changes) {
        return { valid: false, conflict: true, cart: await loadCart(env, sessionId) };
    }

    return { valid: true, cart: await loadCart(env, sessionId) };
}

export async function initializeCart(request, env) {
    const session = await getCartSession(request, env);
    const legacySessionId = session.isNew ? getLegacyCartSession(request) : null;

    if (legacySessionId && legacySessionId !== session.sessionId) {
        const legacy = await env.DB.prepare(`
            SELECT items_json, linked_partner_id FROM carts WHERE session_id = ? LIMIT 1
        `).bind(legacySessionId).first();

        if (legacy) {
            let legacyItems = [];
            try { legacyItems = JSON.parse(legacy.items_json || '[]'); } catch {}
            const current = await loadCart(env, session.sessionId);
            const migrated = await replaceCartItems(env, session.sessionId, legacyItems, current.version);
            if (migrated.valid) {
                await env.DB.batch([
                    env.DB.prepare(`UPDATE carts SET linked_partner_id = ? WHERE session_id = ?`)
                        .bind(legacy.linked_partner_id || null, session.sessionId),
                    env.DB.prepare(`UPDATE orders SET session_id = ? WHERE session_id = ?`)
                        .bind(session.sessionId, legacySessionId),
                    env.DB.prepare(`UPDATE abandoned_checkouts SET cart_session_id = ? WHERE cart_session_id = ?`)
                        .bind(session.sessionId, legacySessionId),
                    env.DB.prepare(`
                        INSERT OR IGNORE INTO cart_aliases (email, session_id, verified, created_at)
                        SELECT email, ?, verified, created_at FROM cart_aliases WHERE session_id = ?
                    `).bind(session.sessionId, legacySessionId),
                ]);
            }
        }
    }

    return { session, cart: await loadCart(env, session.sessionId) };
}
