/**
 * Shared response utilities with security headers.
 * All API endpoints should use these helpers for consistent security posture.
 */

// Supports both custom domain and pages.dev subdomain.
// Update when custom domain (pepmake.com) is fully configured.
const ALLOWED_ORIGIN = 'https://pepmake.pages.dev';

/**
 * Builds standard security headers applied to every API response.
 */
function securityHeaders(origin) {
    const allowedOrigin = origin || ALLOWED_ORIGIN;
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
export function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: securityHeaders(),
    });
}

/**
 * Returns an error JSON response. Never leaks internal error details.
 */
export function errorResponse(userMessage, status = 500, logMessage = null) {
    if (logMessage) {
        console.error(`[${new Date().toISOString()}] ${logMessage}`);
    }
    return new Response(JSON.stringify({
        success: false,
        error: userMessage,
    }), {
        status,
        headers: securityHeaders(),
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
