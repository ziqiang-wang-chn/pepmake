/**
 * The storefront is English-only. The exports below keep their historical
 * names so routing helpers, middleware and the prerender script stay in sync.
 *
 * Old localized URLs are still recognized for redirects: `/es/...`, `/pt/...`,
 * `/fr/...` and `/de/...` permanently redirect to the unprefixed English path.
 */
export const DEFAULT_LOCALE = 'en';

export const LOCALES = [
    { code: 'en', label: 'English', htmlLang: 'en', prefix: '' },
];

export const LOCALE_CODES = LOCALES.map(locale => locale.code);

/** Languages that used to exist; only used to redirect legacy URLs. */
export const RETIRED_LOCALE_CODES = ['es', 'pt', 'fr', 'de'];
export const RETIRED_LOCALE_PREFIXES = RETIRED_LOCALE_CODES.map(code => '/' + code);

/** No translated locales remain. */
export const TRANSLATED_LOCALES = [];

export const LOCALE_PREFIXES = [];

/** Matches `/es`, `/pt/…` etc. at the start of a pathname (not `/estimate`). */
export const LOCALE_PREFIX_PATTERN = new RegExp(`^/(?:${RETIRED_LOCALE_CODES.join('|')})(?=/|$)`);

export const localeEntry = code => LOCALES.find(locale => locale.code === code) || LOCALES[0];

export const isLocaleCode = value => LOCALE_CODES.includes(value);

export const localeLabel = code => localeEntry(code).label;

export const htmlLang = code => localeEntry(code).htmlLang;

/** English-only: every pathname is served without a locale prefix. */
export function localeFromPath() {
    return DEFAULT_LOCALE;
}

/** Strip a retired locale prefix (`/es/products` → `/products`). */
export function stripLocale(pathname = '/') {
    const value = String(pathname || '/');
    const stripped = value.replace(LOCALE_PREFIX_PATTERN, '');
    if (!stripped.startsWith('/')) return '/' + stripped;
    return stripped || '/';
}

/** Path for a locale. Only English remains, so the prefix is always empty. */
export function localePath(_code, pathname = '/') {
    return stripLocale(pathname);
}

/** Article URL. English only. */
export function localizedArticlePath(_code, slug) {
    const base = '/blog';
    return slug ? base + '/' + encodeURIComponent(slug) : base;
}

/** The site no longer auto-switches language; kept for callers. */
export function matchBrowserLocale() {
    return DEFAULT_LOCALE;
}

/** Locale codes a page can advertise as alternates (none). */
export const alternateLocales = [];
