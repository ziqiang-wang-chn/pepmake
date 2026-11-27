/**
 * The storefront is English-only. Routing helpers and middleware share this
 * module; retired locale prefixes are still recognized for redirects.
 *
 * `/es/...`, `/pt/...`, `/fr/...` and `/de/...` redirect to the unprefixed path.
 */
export const DEFAULT_LOCALE = 'en';

export const LOCALES = [
    { code: 'en', label: 'English', htmlLang: 'en', prefix: '' },
];

export const LOCALE_CODES = LOCALES.map(locale => locale.code);

/** Languages that used to exist; only used to redirect legacy URLs. */
export const RETIRED_LOCALE_CODES = ['es', 'pt', 'fr', 'de'];

/** Matches `/es`, `/pt/…` etc. at the start of a pathname (not `/estimate`). */
export const LOCALE_PREFIX_PATTERN = new RegExp(`^/(?:${RETIRED_LOCALE_CODES.join('|')})(?=/|$)`);

export const isLocaleCode = value => LOCALE_CODES.includes(value);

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
