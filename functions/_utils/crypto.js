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

export async function sha256Hex(value) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function timingSafeEqualHex(provided, expected) {
    const encoder = new TextEncoder();
    const [providedHash, expectedHash] = await Promise.all([
        crypto.subtle.digest('SHA-256', encoder.encode(String(provided || '').toLowerCase())),
        crypto.subtle.digest('SHA-256', encoder.encode(String(expected || '').toLowerCase())),
    ]);
    const providedBytes = new Uint8Array(providedHash);
    const expectedBytes = new Uint8Array(expectedHash);
    if (typeof crypto.subtle.timingSafeEqual === 'function') {
        return crypto.subtle.timingSafeEqual(providedBytes, expectedBytes);
    }
    return timingSafeEqualBytes(providedBytes, expectedBytes);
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

function bytesToBase64Url(bytes) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

function base64UrlToBytes(base64Url) {
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
        base64 += '=';
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function base64UrlEncodeText(text) {
    const encoder = new TextEncoder();
    return bytesToBase64Url(encoder.encode(text));
}

function base64UrlDecodeText(base64Url) {
    const bytes = base64UrlToBytes(base64Url);
    const decoder = new TextDecoder();
    return decoder.decode(bytes);
}

function timingSafeEqualBytes(a, b) {
    if (!a || !b || a.byteLength !== b.byteLength) return false;
    let result = 0;
    for (let i = 0; i < a.byteLength; i++) {
        result |= a[i] ^ b[i];
    }
    return result === 0;
}

/**
 * Creates a signed JWT token.
 * @param {Object} payload - Token payload
 * @param {string} secret - Signing secret
 * @param {number} [ttlSeconds=86400] - Token TTL in seconds (default 24h)
 */
export async function createToken(payload, secret, ttlSeconds = 86400) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const headerB64 = base64UrlEncodeText(JSON.stringify(header));
    const payloadB64 = base64UrlEncodeText(JSON.stringify({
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
    const sigB64 = bytesToBase64Url(new Uint8Array(signature));

    return `${data}.${sigB64}`;
}

/**
 * Verifies a JWT token and returns the payload if valid, null otherwise.
 */
export async function verifyToken(token, secret, requiredRole) {
    try {
        if (!token || typeof token !== 'string') return null;
        const parts = token.split('.');
        if (parts.length !== 3) return null;

        const [headerB64, payloadB64, sigB64] = parts;
        if (!headerB64 || !payloadB64 || !sigB64) return null;
        const data = `${headerB64}.${payloadB64}`;

        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
            'raw',
            encoder.encode(secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
        );
        const expectedSigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
        const expectedSigBytes = new Uint8Array(expectedSigBuffer);
        const actualSigBytes = base64UrlToBytes(sigB64);

        if (!timingSafeEqualBytes(expectedSigBytes, actualSigBytes)) {
            console.error('[JWT-VERIFY] Signature mismatch for secret');
            return null;
        }

        // Decode payload
        const payloadJson = base64UrlDecodeText(payloadB64);
        const payload = JSON.parse(payloadJson);

        // Check expiration
        const now = Math.floor(Date.now() / 1000);
        if (payload.exp && payload.exp < now) {
            console.error('[JWT-VERIFY] Token expired', payload.exp, now);
            return null;
        }

        if (requiredRole) return payload.role === requiredRole ? payload : null;

        // The default verifier accepts partner or operations admin tokens.
        if (!payload.partnerId && !payload.isAdmin) {
            console.error('[JWT-VERIFY] Token missing both partnerId and isAdmin fields');
            return null;
        }

        return payload;
    } catch (err) {
        console.error('[JWT-VERIFY-EXCEPTION]', err.message, err.stack);
        return null;
    }
}
