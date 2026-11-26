/**
 * Single source of truth for the storefront languages.
 *
 * Imported by the React app, the Pages Functions (middleware, article pages,
 * sitemap) and the prerender script, so URL prefixes, labels, `lang` attributes
 * and hreflang codes can never drift apart again.
 *
 * English keeps the unprefixed URLs; every other locale lives under its prefix.
 */
export const DEFAULT_LOCALE = 'en';

export const LOCALES = [
    { code: 'en', label: 'English', htmlLang: 'en', prefix: '' },
    { code: 'es', label: 'Español', htmlLang: 'es', prefix: '/es' },
    { code: 'pt', label: 'Português', htmlLang: 'pt-BR', prefix: '/pt' },
    { code: 'fr', label: 'Français', htmlLang: 'fr', prefix: '/fr' },
    { code: 'de', label: 'Deutsch', htmlLang: 'de', prefix: '/de' },
];

export const LOCALE_CODES = LOCALES.map(locale => locale.code);
export const TRANSLATED_LOCALES = LOCALE_CODES.filter(code => code !== DEFAULT_LOCALE);

const PREFIXED_LOCALES = LOCALES.filter(locale => locale.prefix);

/** `/es`, `/pt`, `/fr`, `/de` — the prefixes that may lead a pathname. */
export const LOCALE_PREFIXES = PREFIXED_LOCALES.map(locale => locale.prefix);

/** Matches `/es`, `/pt/…` etc. at the start of a pathname (not `/estimate`). */
export const LOCALE_PREFIX_PATTERN = new RegExp(`^/(?:${PREFIXED_LOCALES.map(locale => locale.code).join('|')})(?=/|$)`);

export const localeEntry = code => LOCALES.find(locale => locale.code === code) || LOCALES[0];

export const isLocaleCode = value => LOCALE_CODES.includes(value);

export const localeLabel = code => localeEntry(code).label;

export const htmlLang = code => localeEntry(code).htmlLang;

/** Locale implied by a pathname; unprefixed paths belong to English. */
export function localeFromPath(pathname = '/') {
    const match = String(pathname || '/').match(LOCALE_PREFIX_PATTERN);
    return match ? match[0].slice(1) : DEFAULT_LOCALE;
}

/** The same pathname without its locale prefix (`/es/products` → `/products`). */
export function stripLocale(pathname = '/') {
    const value = String(pathname || '/');
    const stripped = value.replace(LOCALE_PREFIX_PATTERN, '');
    if (!stripped.startsWith('/')) return '/' + stripped;
    return stripped || '/';
}

/** Path for a locale, built from an unprefixed path. */
export function localePath(code, pathname = '/') {
    const prefix = localeEntry(isLocaleCode(code) ? code : DEFAULT_LOCALE).prefix;
    const base = stripLocale(pathname);
    if (base === '/') return prefix || '/';
    return prefix + base;
}

/** Article URL for a locale, keeping the unprefixed `/blog` catalogue intact. */
export function localizedArticlePath(code, slug) {
    const base = localePath(isLocaleCode(code) ? code : DEFAULT_LOCALE, '/blog');
    return slug ? base + '/' + encodeURIComponent(slug) : base;
}

/**
 * First supported language the browser asks for, honouring the order of
 * `navigator.languages`. Region variants collapse to their primary subtag
 * (`es-MX` → `es`, `pt-BR` → `pt`, `fr-CA` → `fr`, `de-CH` → `de`).
 */
export function matchBrowserLocale(languages, language) {
    const list = Array.isArray(languages) ? languages.filter(Boolean) : [];
    const candidates = list.length ? list : (language ? [language] : []);
    for (const tag of candidates) {
        const primary = String(tag).trim().toLowerCase().split(/[-_]/)[0];
        if (isLocaleCode(primary)) return primary;
    }
    return DEFAULT_LOCALE;
}

/** Locale codes a page can advertise as alternates (everything but English). */
export const alternateLocales = TRANSLATED_LOCALES;
