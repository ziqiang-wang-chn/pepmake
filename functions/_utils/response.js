/**
 * Shared response utilities with security headers.
 * All API endpoints should use these helpers for consistent security posture.
 */

import { getConfig } from './site-config.js';

let _allowedOrigin = null;
let _originLoaded = false;

async function resolveOrigin(env) {
    if (!_originLoaded) {
        _allowedOrigin = env?.ALLOWED_ORIGIN || await getConfig(env, 'ALLOWED_ORIGIN') || 'https://pepmake.pages.dev';
        _originLoaded = true;
    }
    return _allowedOrigin;
}

/**
 * Builds standard security headers applied to every API response.
 */
function securityHeaders(allowedOrigin) {
    return {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
    };
}

/**
 * Returns a successful JSON response with security headers.
 */
export function jsonResponse(data, status = 200, env = null) {
    const origin = env ? (_allowedOrigin || null) : _allowedOrigin;
    return new Response(JSON.stringify(data), {
        status,
        headers: securityHeaders(origin),
    });
}

/**
 * Returns an error JSON response. Never leaks internal error details.
 */
export function errorResponse(userMessage, status = 500, logMessage = null, env = null) {
    if (logMessage) {
        console.error(`[${new Date().toISOString()}] ${logMessage}`);
    }
    const origin = env ? (_allowedOrigin || null) : _allowedOrigin;
    return new Response(JSON.stringify({
        success: false,
        error: userMessage,
    }), {
        status,
        headers: securityHeaders(origin),
    });
}

/**
 * Handles CORS preflight OPTIONS requests.
 */
export function handleOptions() {
    return new Response(null, {
        status: 204,
        headers: securityHeaders(),
    });
}
