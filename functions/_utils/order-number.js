/**
 * Canonical order-number validation and generation.
 *
 * New orders:  PM- + 12 uppercase hex chars (no separator)   e.g. PM-60D7268E9F8A
 * Legacy orders were cut from a UUID string and therefore keep one dash:
 *              PM- + 8 hex + '-' + 3 hex                     e.g. PM-60D7268E-9F8
 * Legacy numbers must stay valid: payment webhooks, status polling and resume
 * links for orders created before the generator fix still carry them.
 */

const NEW_FORMAT = /^PM-[A-F0-9]{8,12}$/;
const LEGACY_FORMAT = /^PM-[A-F0-9]{8}-[A-F0-9]{3,4}$/;

export function normalizeOrderNumber(value) {
    return String(value || '').trim().toUpperCase();
}

export function isValidOrderNumber(value) {
    const normalized = normalizeOrderNumber(value);
    return NEW_FORMAT.test(normalized) || LEGACY_FORMAT.test(normalized);
}

/** Builds a new-format order number from a UUID (dashes stripped). */
export function generateOrderNumber(uuid) {
    const hex = String(uuid || '').replace(/-/g, '').slice(0, 12).toUpperCase();
    return `PM-${hex}`;
}
