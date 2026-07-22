/**
 * Input validation utilities.
 * All user-supplied data must pass through these validators before processing.
 */

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;
const POSTAL_RE = /^[\w\s\-]{3,15}$/;
const SAFE_STRING_RE = /^[^<>{}]*$/; // No angle brackets or curly braces in names/addresses

const MAX_STRING_LENGTH = 200;

/**
 * Trims and validates a required string field.
 * Returns { valid: true, value } or { valid: false, error }.
 */
function sanitizeString(val, maxLen = MAX_STRING_LENGTH) {
    if (typeof val !== 'string') return { valid: false, error: 'Must be a string.' };
    const trimmed = val.trim();
    if (trimmed.length === 0) return { valid: false, error: 'Required field is empty.' };
    if (trimmed.length > maxLen) return { valid: false, error: `Exceeds maximum length of ${maxLen}.` };
    if (!SAFE_STRING_RE.test(trimmed)) return { valid: false, error: 'Contains disallowed characters.' };
    return { valid: true, value: trimmed };
}

/**
 * Validates an email address.
 */
export function validateEmail(email) {
    const result = sanitizeString(email, 254);
    if (!result.valid) return result;
    if (!EMAIL_RE.test(result.value)) return { valid: false, error: 'Invalid email format.' };
    return { valid: true, value: result.value.toLowerCase() };
}

/**
 * Validates a phone number.
 */
export function validatePhone(phone) {
    const result = sanitizeString(phone, 30);
    if (!result.valid) return result;
    if (!PHONE_RE.test(result.value)) return { valid: false, error: 'Invalid phone number format.' };
    return result;
}

/**
 * Validates a postal code.
 */
export function validatePostalCode(code) {
    const result = sanitizeString(code, 15);
    if (!result.valid) return result;
    if (!POSTAL_RE.test(result.value)) return { valid: false, error: 'Invalid postal code format.' };
    return { valid: true, value: result.value.toUpperCase() };
}

/**
 * Validates a general name field.
 */
export function validateName(name) {
    return sanitizeString(name, 150);
}

/**
 * Validates a country code (2-letter ISO).
 */
export function validateCountryCode(code) {
    if (typeof code !== 'string') return { valid: false, error: 'Invalid country code.' };
    const upper = code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(upper)) return { valid: false, error: 'Country code must be 2 letters.' };
    return { valid: true, value: upper };
}

/**
 * Validates a shipping address.
 */
export function validateAddress(address) {
    return sanitizeString(address, 300);
}

/**
 * Validates a quantity (positive integer, max 999).
 */
export function validateQuantity(qty) {
    const num = parseInt(qty, 10);
    if (isNaN(num) || num < 1) return { valid: false, error: 'Quantity must be at least 1.', value: 1 };
    if (num > 999) return { valid: false, error: 'Quantity exceeds maximum of 999.', value: 999 };
    return { valid: true, value: num };
}

/**
 * Validates a promo code format.
 */
export function validatePromoCode(code) {
    if (typeof code !== 'string') return { valid: false, error: 'Invalid code format.' };
    const cleaned = code.toUpperCase().trim().replace(/[^A-Z0-9-]/g, '');
    if (cleaned.length < 2 || cleaned.length > 50) return { valid: false, error: 'Code must be 2-50 characters.' };
    return { valid: true, value: cleaned };
}

/**
 * Validates a complete checkout items array.
 * Each item must have: id (product_id), spec_id, quantity, name, spec.
 * Returns validated items or error.
 */
export function validateItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return { valid: false, error: 'Cart must contain at least one item.' };
    }
    if (items.length > 50) {
        return { valid: false, error: 'Cart cannot exceed 50 items.' };
    }

    const validated = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const id = (item.id || '').toString().trim();
        if (!id) return { valid: false, error: `Item ${i + 1}: Missing product ID.` };

        const specId = parseInt(item.spec_id || item.specId || 0, 10);
        // specId can be 0 (will be looked up by product_id + spec name in backend)

        // Actually enforce quantity validation — reject if invalid
        const qtyResult = validateQuantity(item.quantity || item.qty || 1);
        if (!qtyResult.valid) {
            return { valid: false, error: `Item ${i + 1}: ${qtyResult.error}` };
        }

        validated.push({
            id,
            spec_id: specId,
            name: (item.name || 'Unknown').toString().trim().slice(0, 150),
            spec: (item.spec || item.specification || '').toString().trim().slice(0, 100),
            quantity: qtyResult.value,
        });
    }
    return { valid: true, value: validated };
}
