import { notFoundPage } from './not-found.js';
import { articleImageUrl } from '../../src/data/articleImages.js';
import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import SimpleMarkdownRenderer from '../../src/components/SimpleMarkdownRenderer.jsx';
import { articleSchema, articleBreadcrumbs } from '../../src/lib/articleSchema.js';
import en from '../../src/i18n/en.js';
const site = 'https://pepmake.com';
const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export async function articlePage(context, url, servePage) {
    const match = url.pathname.match(/^\/blog(?:\/([^/]+)\/?)?$/);
    if (!match || !['GET', 'HEAD'].includes(context.request.method)) return;
    let slug;
    try {
        slug = match[1] ? decodeURIComponent(match[1]) : url.searchParams.get('slug');
    } catch {
        return notFoundPage(context.request);
    }
    if (!slug) return;

    const article = await context.env.DB.prepare(`
        SELECT id, slug, title, content, seo_title, seo_keywords, search_description, excerpt, cover_image,
               author, author_role, published_at, indexable, editor_updated_at
        FROM articles WHERE is_published = 1
        AND (lower(slug) = lower(?) OR id = (SELECT article_id FROM article_slug_aliases WHERE lower(slug) = lower(?)))
    `).bind(slug, slug).first();
    if (!article && url.pathname === '/blog/peptide-injection-safety-manual') return;
    if (!article) return notFoundPage(context.request, true);

    const path = '/blog/' + encodeURIComponent(article.slug);
    if (url.pathname !== path || url.searchParams.has('slug')) {
        url.pathname = path;
        url.searchParams.delete('slug');
        return Response.redirect(url.toString(), 301);
    }

    const page = await servePage(!article.editor_updated_at);
    const headers = new Headers(page.headers);
    if (!article.indexable) headers.set('X-Robots-Tag', 'noindex, follow');
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    const response = new Response(page.body, { status: page.status, headers });
    if (context.request.method === 'HEAD' || !page.ok) return response;

    const title = (article.seo_title || article.title) + ' | PEPMAKE';
    const description = article.search_description || article.excerpt || '';
    const canonical = site + path;
    const image = article.cover_image ? new URL(articleImageUrl(article.cover_image), site).href : '';
    const schemaArticle = {
        slug: article.slug, title: article.title, excerpt: article.excerpt, image,
        author: article.author, authorRole: article.author_role, publishedAt: article.published_at,
    };
    const schemas = [
        ['jsonld-article-schema', articleSchema(schemaArticle)],
        ['jsonld-breadcrumb-schema', articleBreadcrumbs(schemaArticle, en['blog.listTitle'])],
    ];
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
        .on('html', { element(node) { node.setAttribute('lang', 'en'); } })
        .on('head link[rel="canonical"]', { element(node) { node.remove(); } });
    if (!headers.has('X-PM-Cache') && article.content) {
        const body = await renderToReadableStream(createElement('main', { id: 'main-content' },
            createElement('a', { href: '/blog' }, 'Back to Research Library'),
            createElement('article', null,
                createElement('h1', null, article.title),
                createElement(SimpleMarkdownRenderer, { content: article.content }),
            ),
        ));
        rewriter.on('#root', {
            element(node) {
                node.setInnerContent(body, { html: true });
            },
        });
    }
    for (const [attr, key] of tags) {
        rewriter.on(`meta[${attr}="${key}"]`, { element(node) { node.remove(); } });
    }
    for (const [id] of schemas) {
        rewriter.on(`script[id="${id}"]`, { element(node) { node.remove(); } });
    }
    return rewriter.on('head', {
        element(node) {
            node.append(`<title data-pepmake-snapshot>${escape(title)}</title><link data-pepmake-snapshot rel="canonical" href="${escape(canonical)}">`, { html: true });
            for (const [attr, key, value] of tags) {
                if (value) node.append(`<meta data-pepmake-snapshot ${attr}="${key}" content="${escape(value)}">`, { html: true });
            }
            for (const [id, schema] of schemas) {
                const json = JSON.stringify(schema).replace(/</g, '\\u003c');
                node.append(`<script id="${id}" type="application/ld+json">${json}</script>`, { html: true });
            }
        },
    }).transform(response);
}

export async function articleSitemap(context, base) {
    if (!base.ok || context.request.method === 'HEAD') return base;
    const { results } = await context.env.DB.prepare(
        "SELECT slug, substr(COALESCE(NULLIF(editor_updated_at, ''), NULLIF(published_at, ''), substr(created_at, 1, 10)), 1, 10) AS lastmod FROM articles WHERE is_published = 1 AND indexable = 1 ORDER BY slug"
    ).all();
    const entries = results.map(({ slug, lastmod }) => {
        const loc = `${site}/blog/${encodeURIComponent(slug)}`;
        return lastmod
            ? `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`
            : `  <url><loc>${loc}</loc></url>`;
    }).join('\n');
    const xml = (await base.text())
        .replace(/<url>\s*<loc>https:\/\/pepmake\.com\/blog\/[^<]+<\/loc>[\s\S]*?<\/url>/g, '')
        .replace('</urlset>', entries + '\n</urlset>');
    return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
    });
}
