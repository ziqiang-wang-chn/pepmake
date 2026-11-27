/**
 * Feedback copy is stored as plain English strings/arrays. Older rows used
 * `{ en, es, ... }` objects; keep a tiny compatibility layer so a single
 * unexpected legacy row cannot render an empty card.
 */
export function pickFeedbackText(value, lang = 'en') {
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') return value[lang] ?? value.en ?? '';
    return value ?? '';
}

export function feedbackParagraphs(value, lang = 'en') {
    const picked = pickFeedbackText(value, lang);
    if (!picked) return [];
    return Array.isArray(picked) ? picked.filter(Boolean) : [picked];
}
