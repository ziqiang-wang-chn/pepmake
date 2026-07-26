/**
 * Cloudflare Pages Functions middleware.
 * Handles CORS preflight and attaches security headers to all API responses.
 * Resolves ALLOWED_ORIGIN from env → D1 site_config on first request.
 */
import { getConfig } from './_utils/site-config.js';

let _origin = null;

async function getOrigin(env) {
    if (!_origin) {
        _origin = env?.ALLOWED_ORIGIN || await getConfig(env, 'ALLOWED_ORIGIN') || 'https://pepmake.pages.dev';
    }
    return _origin;
}

export async function onRequestOptions(context) {
    const origin = await getOrigin(context.env);
    return new Response(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Max-Age': '86400',
        },
    });
}

/**
 * Attach security headers to all API responses.
 */
export async function onRequest(context) {
    const response = await context.next();
    const url = new URL(context.request.url);

    // Only add security headers to API routes
    if (url.pathname.startsWith('/api/')) {
        const headers = new Headers(response.headers);
        const origin = await getOrigin(context.env);

        headers.set('Access-Control-Allow-Origin', origin);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'DENY');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        headers.set('X-XSS-Protection', '0');

        const csp = [
            "default-src 'none'",
            "frame-ancestors 'none'",
        ];
        headers.set('Content-Security-Policy', csp.join('; '));

        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    }

    return response;
}
