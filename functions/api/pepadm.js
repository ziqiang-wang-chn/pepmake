import { jsonResponse, errorResponse } from '../_utils/response.js';
import { createToken, sha256Hex, timingSafeEqualHex, verifyToken } from '../_utils/crypto.js';
import { checkRateLimit } from '../_utils/rate-limit.js';
import { findReusablePublication, publicationProgress, stageValidatedPublication, validatePublication } from '../_utils/article-publication.js';
import { articleImageUrl, isArticleR2Image } from '../../src/data/articleImages.js';
import { articleMarkdownStructure } from '../_utils/article-markdown.js';
import { runArticlePublication } from '../../workers/article-publication.js';
import { backfillTranslations, translationGaps } from '../_utils/article-backfill.js';

const fields = ['title', 'content', 'cover_image', 'cover_alt', 'search_description', 'seo_title', 'related_products'];

async function login(request, env) {
    const secret = env.ADMIN_JWT_SECRET || env.JWT_SECRET;
    if (!env.BLOG_ADM_PASS || !secret) return errorResponse('文章后台登录尚未配置。', 503);
    try {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        if (!(await checkRateLimit(env, 'blog-admin-login', ip, 5, 300))) {
            return errorResponse('登录尝试次数过多，请稍后再试。', 429);
        }
        const body = await request.json().catch(() => null);
        if (typeof body?.password !== 'string' || !body.password) {
            return errorResponse('请输入文章后台密码。', 400);
        }
        const [provided, expected] = await Promise.all([sha256Hex(body.password), sha256Hex(env.BLOG_ADM_PASS)]);
        if (!(await timingSafeEqualHex(provided, expected))) return errorResponse('密码错误。', 401);
        const token = await createToken({ role: 'blog_admin' }, secret, 1800);
        return jsonResponse({ token });
    } catch (error) {
        return errorResponse('登录暂不可用，请重试。', 500, error.message);
    }
}

async function isBlogAdmin(request, env) {
    const token = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
    const secret = env.ADMIN_JWT_SECRET || env.JWT_SECRET;
    if (!token || !secret || !env.BLOG_ADM_PASS) return false;
    return Boolean(await verifyToken(token, secret, 'blog_admin'));
}

async function uploadCover(request, env) {
    if (!env.BUCKET) return errorResponse('封面存储暂不可用。', 503);

    const maxBytes = 5 * 1024 * 1024;
    if (Number(request.headers.get('Content-Length')) > maxBytes) {
        return errorResponse('封面图片不得超过 5 MB。', 413);
    }
    try {
        const bytes = await request.arrayBuffer();
        if (bytes.byteLength > maxBytes) return errorResponse('封面图片不得超过 5 MB。', 413);
        const header = new TextDecoder().decode(bytes.slice(0, 16));
        if (!header.startsWith('RIFF') || !/^WEBPVP8[ LX]/.test(header.slice(8))) {
            return errorResponse('请选择有效的 WebP 文件。请先转换图片格式再上传。', 415);
        }
        const key = 'research/article-cover-' + crypto.randomUUID() + '.webp';
        await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: 'image/webp' } });
        return jsonResponse({ cover_image: '/r2/' + key }, 201);
    } catch (error) {
        console.error('[Article cover upload]', error);
        return errorResponse('封面上传失败，请重试。', 500);
    }
}

export async function onRequestGet({ request, env }) {
    if (!(await isBlogAdmin(request, env))) return errorResponse('请登录文章后台。', 401);
    const params = new URL(request.url).searchParams;
    const publicationId = params.get('publication');
    if (publicationId) {
        const publication = await publicationProgress(env.DB, publicationId);
        return publication ? jsonResponse({ publication }) : errorResponse('找不到发布任务。', 404);
    }
    if (params.has('publications')) {
        const { results } = await env.DB.prepare(
            'SELECT id, status, created_at FROM article_publications ORDER BY created_at DESC, id DESC LIMIT 30'
        ).all();
        return jsonResponse({ publications: results });
    }
    const exportId = params.get('export');    if (exportId) {
        const { results } = await env.DB.prepare(`SELECT slug, locale, content_json FROM article_publication_items AS item
            JOIN article_publications AS publication ON publication.id = item.publication_id
            WHERE publication.id = ? AND publication.status = 'published' ORDER BY slug, locale`)
            .bind(exportId).all();
        if (!results.length) return errorResponse('找不到已发布的任务。', 404);
        return jsonResponse({ versions: results.map(({ slug, locale, content_json }) => ({
            slug, locale, content: JSON.parse(content_json).content,
        })) });
    }
    // Read-only inventory of published articles missing (or stale for) a translation.
    if (params.has('translation-gaps')) {
        const gaps = await translationGaps(env.DB);
        return jsonResponse({ gaps });
    }
    const id = params.get('id');
    if (id) {
        const article = await env.DB.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first();
        return article ? jsonResponse({ article }) : errorResponse('找不到这篇文章。', 404);
    }
    const { results } = await env.DB.prepare(
        'SELECT id, title, slug, published_at, is_published FROM articles ORDER BY id DESC'
    ).all();
    return jsonResponse({ articles: results });
}

export async function onRequestPost({ request, env }) {
    const action = new URL(request.url).searchParams.get('action');
    if (action === 'process-publication') {
        const token = request.headers.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
        if (!token || !env.ARTICLE_PUBLICATION_TOKEN ||
            !(await timingSafeEqualHex(await sha256Hex(token), await sha256Hex(env.ARTICLE_PUBLICATION_TOKEN)))) {
            return errorResponse('Unauthorized', 401);
        }
        await runArticlePublication(env);
        return jsonResponse({ success: true });
    }
    if (action === 'login') return login(request, env);
    if (!(await isBlogAdmin(request, env))) return errorResponse('请登录文章后台。', 401);
    if (action === 'upload-cover') {
        return uploadCover(request, env);
    }
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) {
        return errorResponse('请求必须使用 JSON 格式。', 415);
    }
    if (Number(request.headers.get('Content-Length')) > 2 * 1024 * 1024) {
        return errorResponse('文章请求不得超过 2 MB。', 413);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
        return errorResponse('文章字段格式有误。', 400);
    }
    if (body.action === 'retry-publication') {
        const scope = body.scope === 'all' ? 'all' : 'failed';
        const task = await env.DB.prepare("SELECT id FROM article_publications WHERE id = ? AND status = 'failed' AND lease_until = 0")
            .bind(body.id).first();
        if (!task) return errorResponse('任务暂不可重试。', 409);
        const reset = scope === 'all'
            ? env.DB.prepare(`UPDATE article_publication_items SET error = NULL, started_at = NULL
                WHERE publication_id = ? AND content_json IS NULL`).bind(body.id)
            : env.DB.prepare(`UPDATE article_publication_items SET error = NULL, started_at = NULL
                WHERE publication_id = ? AND content_json IS NULL AND error IS NOT NULL`).bind(body.id);
        await env.DB.batch([
            env.DB.prepare("UPDATE article_publications SET status = 'queued', error = NULL WHERE id = ?").bind(body.id),
            reset,
        ]);
        return jsonResponse({ publicationId: body.id, scope });
    }
    if (body.action === 'cancel-publication') {
        const result = await env.DB.prepare(`UPDATE article_publications SET status = 'cancelled', error = '已人工取消'
            WHERE id = ? AND status IN ('queued', 'ready', 'translating')`).bind(body.id).run();
        return result.meta.changes ? jsonResponse({ publicationId: body.id, cancelled: true }) : errorResponse('任务已结束，无法取消。', 409);
    }
    if (body.action === 'backfill-translations') {
        try {
            const result = await backfillTranslations(env, {
                slugs: Array.isArray(body.slugs) ? body.slugs : undefined,
                locales: Array.isArray(body.locales) ? body.locales : undefined,
                limit: body.limit,
            });
            return jsonResponse(result, result.failed.length ? 207 : 200);
        } catch (error) {
            return errorResponse(error.message, error.status || 500, error.message);
        }
    }
    if (body.action === 'validate-batch') {
        try {
            const articles = await validatePublication(env.DB, body.articles);
            return jsonResponse({ articles: articles.map(({ slug, title }) => ({ slug, title })) });
        } catch (error) {
            return errorResponse(error.message, 400);
        }
    }
    if (body.action === 'publish-batch' || body.action === 'publish') {
        const articles = body.action === 'publish' ? [body] : body.articles;
        if (body.action === 'publish' && !body.slug && typeof body.title === 'string') {
            body.slug = body.title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || crypto.randomUUID();
        }
        const id = body.publicationId ?? crypto.randomUUID();
        if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return errorResponse('发布任务 ID 无效。', 400);
        const exists = () => env.DB.prepare('SELECT id FROM article_publications WHERE id = ?').bind(id).first();
        try {
            if (await exists()) return jsonResponse({ publicationId: id, reused: true }, 202);
            const snapshots = await validatePublication(env.DB, articles);
            const reusable = await findReusablePublication(env.DB, snapshots);
            if (reusable) return jsonResponse({ publicationId: reusable, reused: true });
            await stageValidatedPublication(env.DB, id, snapshots);
            return jsonResponse({ publicationId: id, reused: false }, 202);
        } catch (error) {
            if (/unique constraint/i.test(error.message) && await exists()) return jsonResponse({ publicationId: id, reused: true }, 202);
            return errorResponse(error.message, 400);
        }
    }

    // ACTION: DELETE — permanently removes the article row.
    if (body.action === 'delete') {
        if (!Number.isSafeInteger(body.id) || body.id <= 0) {
            return errorResponse('请选择要删除的文章。', 400);
        }
        const target = await env.DB.prepare('SELECT id, title, slug FROM articles WHERE id = ?')
            .bind(body.id).first();
        if (!target) return errorResponse('找不到这篇文章。', 404);
        await env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(body.id).run();
        return jsonResponse({ success: true, id: target.id, slug: target.slug, message: '已删除《' + target.title + '》' });
    }

    if (fields.some(field => typeof body[field] !== 'string') ||
        (body.seo_keywords !== undefined && typeof body.seo_keywords !== 'string') ||
        typeof body.slug !== 'string' || typeof body.indexable !== 'boolean' ||
        body.action !== 'save' ||
        body.content.length > 48000 ||
        (body.id != null && (!Number.isSafeInteger(body.id) || body.id <= 0))) {
        return errorResponse('文章字段格式有误。', 400);
    }
    const [title, content, rawCover, alt, description, seoTitle, related] = fields.map(field => body[field].trim());
    const cover = articleImageUrl(rawCover);
    if (!title || !content) return errorResponse('请填写文章标题和正文。', 400);
    if (cover && !isArticleR2Image(cover)) {
        return errorResponse('封面请填写已上传的 /r2/ 图片路径。', 400);
    }
    if (articleMarkdownStructure(content).images.some(url => !isArticleR2Image(articleImageUrl(url)))) {
        return errorResponse('正文插图请使用已上传的 /r2/ 图片路径。', 400);
    }
    const slug = body.slug.trim() || title.normalize('NFKC').toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || crypto.randomUUID();
    if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,179}$/u.test(slug)) return errorResponse('URL 别名最多 180 个字符，只能包含文字、数字、连字符和下划线，并以文字或数字开头。', 400);

    const keywords = body.seo_keywords?.trim() ?? null;
    const values = [slug, title, body.content, cover || null, alt, description, seoTitle, related, Number(body.indexable)];
    try {
        const articleId = body.id ?? 0;
        const conflict = await env.DB.prepare(`
            SELECT 1 AS taken FROM articles WHERE slug = ? AND id <> ?
            UNION ALL
            SELECT 1 FROM article_slug_aliases WHERE slug = ? AND article_id <> ?
            LIMIT 1
        `).bind(slug, articleId, slug, articleId).first();
        if (conflict) return errorResponse('这个 URL 别名已被使用。', 409);

        const article = body.id
            ? await env.DB.prepare(`
                UPDATE articles SET slug = ?, title = ?, content = ?, cover_image = ?, cover_alt = ?,
                    search_description = ?, seo_title = ?, related_products = ?, indexable = ?,
                    seo_keywords = COALESCE(?, seo_keywords),
                    editor_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
                WHERE id = ? AND is_published = 0 RETURNING *
            `).bind(...values, keywords, body.id).first()
            : await env.DB.prepare(`
                INSERT INTO articles (slug, title, content, cover_image, cover_alt, search_description, seo_title,
                    related_products, indexable, seo_keywords, excerpt, author, is_published, published_at, editor_updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'PEPMAKE Research Team', 0,
                    NULL, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
                RETURNING *
            `).bind(...values, keywords).first();
        return article ? jsonResponse({ article }) : errorResponse('仅未发布的文章可以保存为草稿。', 409);
    } catch (error) {
        if (/UNIQUE constraint failed: articles.slug|article slug reserved/.test(error.message)) {
            return errorResponse('这个 URL 别名已被使用。', 409);
        }
        console.error('[Article editor]', error);
        return errorResponse('保存失败，请重试。', 500);
    }
}
