import { LOCALE_CODES, localizedArticlePath as sharedArticlePath } from '../../src/config/locales.js';

/**
 * Languages an article can exist in. English is the source; the rest are
 * machine translations generated from the same English row.
 */
export const articleLocales = LOCALE_CODES;

export function localizedArticlePath(locale, slug) {
    return sharedArticlePath(locale, slug);
}

export async function articleVersions(db, id) {
    const { results } = await db.prepare('SELECT locale FROM article_translations WHERE article_id = ?')
        .bind(id).all();
    // Keep a stable display order: English first, then the configured locale order.
    const published = new Set(results.map(row => row.locale));
    return articleLocales.filter(locale => locale === 'en' || published.has(locale));
}
