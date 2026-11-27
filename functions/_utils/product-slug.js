/**
 * Generates a clean URL slug from a product display name, e.g.
 * "BPC157" -> "bpc-157", "CJC-1295 DAC" -> "cjc-1295-dac", "IGF-1LR3" -> "igf-1-lr3".
 */
export function slugifyProductName(name) {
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

export function cleanProductName(name) {
    return (name || '').replace(/[一-龥]/g, '').trim();
}
