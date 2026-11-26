export const articleLocales = ['en', 'es', 'fr', 'de'];

export function localizedArticlePath(locale, slug) {
    const base = (locale === 'en' ? '' : '/' + locale) + '/blog';
    return slug ? base + '/' + encodeURIComponent(slug) : base;
}

export async function articleVersions(db, id) {
    const { results } = await db.prepare('SELECT locale FROM article_translations WHERE article_id = ?')
        .bind(id).all();
    return ['en', ...results.map(row => row.locale)];
}
