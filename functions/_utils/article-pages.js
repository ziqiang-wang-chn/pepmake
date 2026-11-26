import { notFoundPage } from './not-found.js';
import { articleImageUrl } from '../../src/data/articleImages.js';
import { articleVersions, localizedArticlePath } from './article-locales.js';
import { DEFAULT_LOCALE, LOCALE_PREFIXES, htmlLang } from '../../src/config/locales.js';
const site = 'https://pepmake.com';
// `/es|pt|fr|de` without the leading slash.
const LOCALE_ALT = LOCALE_PREFIXES.map(prefix => prefix.slice(1)).join('|');
const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export async function articlePage(context, url, servePage) {
    const match = url.pathname.match(new RegExp(`^\\/(?:(${LOCALE_ALT})\\/)?blog(?:\\/([^/]+)\\/?)?$`));
    if (!match || !['GET', 'HEAD'].includes(context.request.method)) return;
    let slug;
    try {
        slug = match[2] ? decodeURIComponent(match[2]) : url.searchParams.get('slug');
    } catch {
        return notFoundPage(context.request);
    }
    if (!slug) return;

    const article = await context.env.DB.prepare(`
        SELECT id, slug, title, seo_title, seo_keywords, search_description, excerpt, cover_image, indexable, editor_updated_at
        FROM articles WHERE is_published = 1
        AND (slug = ? OR id = (SELECT article_id FROM article_slug_aliases WHERE slug = ?))
    `).bind(slug, slug).first();
    if (!article && url.pathname === '/blog/peptide-injection-safety-manual') return;
    if (!article) return notFoundPage(context.request, true);

    const locale = match[1] || DEFAULT_LOCALE;
    const versions = await articleVersions(context.env.DB, article.id);
    if (!versions.includes(locale)) return notFoundPage(context.request, true);
    if (locale !== DEFAULT_LOCALE) {
        const translation = await context.env.DB.prepare('SELECT content_json FROM article_translations WHERE article_id = ? AND locale = ?')
            .bind(article.id, locale).first();
        const fields = JSON.parse(translation.content_json);
        for (const key of ['title', 'seo_title', 'seo_keywords', 'search_description', 'excerpt']) article[key] = fields[key];
    }
    const path = localizedArticlePath(locale, article.slug);
    if (url.pathname !== path || url.searchParams.has('slug')) {
        url.pathname = path;
        url.searchParams.delete('slug');
        return Response.redirect(url.toString(), 301);
    }

    const page = await servePage(locale === 'en' && !article.editor_updated_at);
    const headers = new Headers(page.headers);
    if (!article.indexable) headers.set('X-Robots-Tag', 'noindex, follow');
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    const response = new Response(page.body, { status: page.status, headers });
    if (context.request.method === 'HEAD' || !page.ok) return response;

    const title = (article.seo_title || article.title) + ' | PEPMAKE';
    const description = article.search_description || article.excerpt || '';
    const canonical = site + path;
    const image = article.cover_image ? new URL(articleImageUrl(article.cover_image), site).href : '';
    const tags = [
        ['name', 'description', description],
        ['name', 'keywords', article.seo_keywords],
        ['property', 'og:type', 'article'],
        ['property', 'og:title', title],
        ['property', 'og:description', description],
        ['property', 'og:url', canonical],
        ['property', 'og:image', image],
        ['name', 'twitter:title', title],
        ['name', 'twitter:description', description],
        ['name', 'twitter:image', image],
        ['name', 'robots', article.indexable ? '' : 'noindex, follow'],
    ];
    const rewriter = new HTMLRewriter()
        .on('head title', { element(node) { node.remove(); } })
        .on('html', { element(node) { node.setAttribute('lang', htmlLang(locale)); } })
        .on('head link[rel="canonical"], head link[hreflang]', { element(node) { node.remove(); } });
    for (const [attr, key] of tags) {
        rewriter.on(`meta[${attr}="${key}"]`, { element(node) { node.remove(); } });
    }
    return rewriter.on('head', {
        element(node) {
            node.append(`<title data-pepmake-snapshot>${escape(title)}</title><link data-pepmake-snapshot rel="canonical" href="${escape(canonical)}">`, { html: true });
            if (article.indexable) {
                for (const version of [...versions, 'x-default']) {
                    const path = localizedArticlePath(version === 'x-default' ? DEFAULT_LOCALE : version, article.slug);
                    node.append(`<link data-pepmake-snapshot rel="alternate" hreflang="${version}" href="${escape(site + path)}">`, { html: true });
                }
            }
            for (const [attr, key, value] of tags) {
                if (value) node.append(`<meta data-pepmake-snapshot ${attr}="${key}" content="${escape(value)}">`, { html: true });
            }
        },
    }).transform(response);
}

export async function articleSitemap(context, base) {
    if (!base.ok || context.request.method === 'HEAD') return base;
    const { results } = await context.env.DB.prepare(
        `SELECT slug, 'en' AS locale FROM articles WHERE is_published = 1 AND indexable = 1
        UNION ALL SELECT articles.slug, article_translations.locale FROM articles
        JOIN article_translations ON article_translations.article_id = articles.id
        WHERE articles.is_published = 1 AND articles.indexable = 1 ORDER BY slug, locale`
    ).all();
    const entries = results.map(({ slug, locale }) => `  <url><loc>${site}${localizedArticlePath(locale, slug)}</loc></url>`).join('\n');
    const xml = (await base.text())
        .replace(new RegExp(`<url>\\s*<loc>https:\\/\\/pepmake\\.com\\/(?:(?:${LOCALE_ALT})\\/)?blog\\/[^<]+<\\/loc>[\\s\\S]*?<\\/url>`, 'g'), '')
        .replace('</urlset>', entries + '\n</urlset>');
    return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
    });
}
