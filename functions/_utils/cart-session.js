const CART_COOKIE = 'pepmake_cart';
const CART_TTL_SECONDS = 30 * 24 * 60 * 60;

function parseCookies(header) {
    const cookies = new Map();
    for (const part of (header || '').split(';')) {
        const separator = part.indexOf('=');
        if (separator < 1) continue;
        const name = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        if (name) cookies.set(name, value);
    }
    return cookies;
}

function randomToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashCartToken(token) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function buildCookie(request, token) {
    const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
    return `${CART_COOKIE}=${token}; Path=/; Max-Age=${CART_TTL_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

export function appendCartCookie(response, setCookie) {
    if (setCookie) response.headers.append('Set-Cookie', setCookie);
    return response;
}

export function isSameOriginRequest(request) {
    const origin = request.headers.get('Origin');
    return !origin || origin === new URL(request.url).origin;
}

export async function getCartSession(request, env, { create = true } = {}) {
    const cookies = parseCookies(request.headers.get('Cookie'));
    let token = cookies.get(CART_COOKIE) || '';
    let setCookie = null;
    let isNew = false;

    if (!/^[a-f0-9]{64}$/i.test(token)) {
        if (!create) return null;
        token = randomToken();
        setCookie = buildCookie(request, token);
        isNew = true;
    }

    const sessionId = await hashCartToken(token.toLowerCase());
    if (create) {
        await env.DB.prepare(`
            INSERT OR IGNORE INTO carts
                (session_id, items_json, version, created_at, updated_at)
            VALUES (?, '[]', 0, datetime('now'), datetime('now'))
        `).bind(sessionId).run();
    }

    return { sessionId, setCookie, isNew };
}

export function getLegacyCartSession(request) {
    const value = (request.headers.get('X-Legacy-Cart-Session') || '').trim();
    return /^[A-Za-z0-9-]{16,100}$/.test(value) ? value : null;
}
