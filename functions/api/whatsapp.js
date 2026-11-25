/**
 * GET /api/whatsapp?agent=<id>&text=<prefilled message>
 *
 * Public WhatsApp CTA target. The page links here instead of wa.me so that no
 * phone number ever ships to the browser (DOM, JS bundle, prerendered HTML).
 * The real number is resolved server-side from the hidden alias pool and is
 * only present in the 302 Location header, as required for the redirect.
 */
import { resolveWhatsAppNumber } from '../_utils/whatsapp.js';

const MAX_TEXT_LENGTH = 300;
const DEFAULT_TEXT = 'Hi PEPMAKE, I would like to inquire about research peptides & custom synthesis.';

function notFound() {
    return new Response('Not Found', {
        status: 404,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex',
        },
    });
}

export async function onRequestGet({ request }) {
    const url = new URL(request.url);
    const agentId = (url.searchParams.get('agent') || '').trim();
    const number = resolveWhatsAppNumber(agentId);
    if (!number) return notFound();

    const message = (url.searchParams.get('text') || '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .trim()
        .slice(0, MAX_TEXT_LENGTH) || DEFAULT_TEXT;

    return new Response(null, {
        status: 302,
        headers: {
            Location: 'https://wa.me/' + number + '?text=' + encodeURIComponent(message),
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            'X-Robots-Tag': 'noindex',
        },
    });
}
