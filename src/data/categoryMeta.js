import rawCategoryMeta from '../../content/category-meta.json' with { type: 'json' };
import { DEFAULT_LOCALE, isLocaleCode } from '../config/locales';

/**
 * Category copy (name, SEO title, intro) per locale, stored in
 * content/category-meta.json so translators can edit one file.
 * A locale without its own entry falls back to English.
 */
export const CATEGORY_META = rawCategoryMeta;

export const CATEGORY_SLUGS = Object.keys(CATEGORY_META[DEFAULT_LOCALE] || {});

export function categoryMeta(locale, slug) {
    const code = isLocaleCode(locale) ? locale : DEFAULT_LOCALE;
    return CATEGORY_META[code]?.[slug] || CATEGORY_META[DEFAULT_LOCALE]?.[slug] || null;
}

export function categoryName(locale, slug) {
    const meta = categoryMeta(locale, slug);
    if (meta?.name) return meta.name;
    return slug ? String(slug).replace(/-/g, ' ') : '';
}
