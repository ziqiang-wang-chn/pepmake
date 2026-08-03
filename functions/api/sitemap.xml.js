/**
 * GET /api/sitemap.xml
 * Dynamically generates sitemap from D1 articles table.
 */
import { getSiteUrl } from '../_utils/site-config.js';

export async function onRequestGet({ env }) {
    try {
        const siteUrl = await getSiteUrl(env);
        const articles = await env.DB.prepare(
            `SELECT slug, published_at FROM articles WHERE is_published = 1 ORDER BY published_at DESC`
        ).all();

        const urls = (articles.results || []).map(a => `
  <url>
    <loc>${siteUrl}/blog/${a.slug}</loc>
    <lastmod>${a.published_at || '2026-01-01'}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`).join('');

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${siteUrl}/products</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${siteUrl}/blog</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${siteUrl}/quality</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${siteUrl}/custom</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${siteUrl}/faq</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${siteUrl}/contact</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>${urls}
</urlset>`;

        return new Response(xml, {
            headers: {
                'Content-Type': 'application/xml; charset=utf-8',
                'X-Robots-Tag': 'noindex',
                'Cache-Control': 'public, max-age=3600'
            }
        });
    } catch {
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`, {
            status: 500,
            headers: { 'Content-Type': 'application/xml' }
        });
    }
}
