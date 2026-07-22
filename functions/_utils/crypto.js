/**
 * Cryptographic utilities for password hashing and JWT token management.
 * Uses Web Crypto API (available in Cloudflare Workers runtime).
 */

const PBKDF2_ITERATIONS = 100000;
const PBKDF2_HASH = 'SHA-256';
const PBKDF2_KEY_LEN = 256; // bits

/**
 * Generates a cryptographically secure random hex string.
 */
export function generateSalt(length = 32) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates a cryptographically secure random UUID v4.
 */
export function generateUUID() {
    return crypto.randomUUID();
}

/**
 * Hashes a password using PBKDF2 with a given salt.
 * Returns hex-encoded hash.
 */
export async function hashPassword(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt: encoder.encode(salt),
            iterations: PBKDF2_ITERATIONS,
            hash: PBKDF2_HASH,
        },
        keyMaterial,
        PBKDF2_KEY_LEN
    );
    return Array.from(new Uint8Array(derivedBits))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

/**
 * Verifies a password against a stored hash and salt.
 * The stored password_hash field should contain "salt:hash".
 */
export async function verifyPassword(password, storedValue) {
    const parts = storedValue.split(':');
    if (parts.length !== 2) {
        // Legacy plaintext fallback — logs warning, still works during migration
        console.warn('[AUTH] Legacy plaintext password detected — upgrade recommended');
        return password === storedValue;
    }
    const [salt, storedHash] = parts;
    const computedHash = await hashPassword(password, salt);
    // Constant-time comparison
    return timingSafeEqual(computedHash, storedHash);
}

/**
 * Creates the stored password value: "salt:hash".
 */
export async function createPasswordRecord(password) {
    const salt = generateSalt(32);
    const hash = await hashPassword(password, salt);
    return `${salt}:${hash}`;
}

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function timingSafeEqual(a, b) {
    if (a.length !== b.length) {
        return false;
    }
    let result = 0;
    for (let i = 0; i < a.length; i++) {
        result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
}

// ---- JWT (HMAC-SHA256) ----

function base64UrlEncode(str) {
    // btoa is available in Workers runtime
    return btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

function base64UrlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return atob(str);
}

/**
 * Creates a signed JWT token.
 * @param {Object} payload - Token payload
 * @param {string} secret - Signing secret
 * @param {number} [ttlSeconds=86400] - Token TTL in seconds (default 24h)
 */
export async function createToken(payload, secret, ttlSeconds = 86400) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const headerB64 = base64UrlEncode(JSON.stringify(header));
    const payloadB64 = base64UrlEncode(JSON.stringify({
        ...payload,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }));
    const data = `${headerB64}.${payloadB64}`;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
    const sigB64 = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));

    return `${data}.${sigB64}`;
}

/**
 * Verifies a JWT token and returns the payload if valid, null otherwise.
 */
export async function verifyToken(token, secret) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;

        const [headerB64, payloadB64, sigB64] = parts;
        if (!headerB64 || !payloadB64 || !sigB64) return null;
        const data = `${headerB64}.${payloadB64}`;

        // Verify signature
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
            'raw',
            encoder.encode(secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['verify']
        );
        // Validate base64 signature before decoding
        const sigDecoded = sigB64.replace(/-/g, '+').replace(/_/g, '/');
        if (!/^[A-Za-z0-9+/=]+$/.test(sigDecoded)) return null;
        const sigBytes = Uint8Array.from(atob(sigDecoded), c => c.charCodeAt(0));
        const isValid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(data));
        if (!isValid) return null;

        // Decode payload
        const payload = JSON.parse(base64UrlDecode(payloadB64));

        // Check expiration
        if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }

        // Validate required fields
        if (!payload.sub && !payload.partnerId) return null;

        return payload;
    } catch {
        return null;
    }
}
