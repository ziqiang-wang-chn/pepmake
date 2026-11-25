import { jsonResponse, errorResponse } from '../_utils/response.js';
import { createToken, sha256Hex, timingSafeEqualHex, verifyToken } from '../_utils/crypto.js';
import { checkRateLimit } from '../_utils/rate-limit.js';
import { articleImageUrl, hasNonR2ArticleImages, isArticleR2Image } from '../../src/data/articleImages.js';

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
    const id = new URL(request.url).searchParams.get('id');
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
    if (action === 'login') return login(request, env);
    if (!(await isBlogAdmin(request, env))) return errorResponse('请登录文章后台。', 401);
    if (action === 'upload-cover') {
        return uploadCover(request, env);
    }
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) {
        return errorResponse('请求必须使用 JSON 格式。', 415);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
        return errorResponse('文章字段格式有误。', 400);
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
        !['save', 'publish'].includes(body.action) ||
        (body.id != null && (!Number.isSafeInteger(body.id) || body.id <= 0))) {
        return errorResponse('文章字段格式有误。', 400);
    }
    const [title, content, rawCover, alt, description, seoTitle, related] = fields.map(field => body[field].trim());
    const cover = articleImageUrl(rawCover);
    if (!title || !content) return errorResponse('请填写文章标题和正文。', 400);
    if (cover && !isArticleR2Image(cover)) {
        return errorResponse('封面请填写已上传的 /r2/ 图片路径。', 400);
    }
    if (hasNonR2ArticleImages(content)) {
        return errorResponse('正文插图请使用已上传的 /r2/ 图片路径。', 400);
    }
    const slug = body.slug.trim() || title.normalize('NFKC').toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || crypto.randomUUID();
    if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,179}$/u.test(slug)) return errorResponse('URL 别名最多 180 个字符，只能包含文字、数字、连字符和下划线，并以文字或数字开头。', 400);

    const publish = Number(body.action === 'publish');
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
                    editor_updated_at = CURRENT_TIMESTAMP,
                    is_published = MAX(COALESCE(is_published, 0), ?),
                    published_at = CASE WHEN is_published = 1 OR ? = 1
                        THEN COALESCE(NULLIF(published_at, ''), CURRENT_TIMESTAMP) ELSE published_at END
                WHERE id = ? RETURNING *
            `).bind(...values, keywords, publish, publish, body.id).first()
            : await env.DB.prepare(`
                INSERT INTO articles (slug, title, content, cover_image, cover_alt, search_description, seo_title,
                    related_products, indexable, seo_keywords, excerpt, author, is_published, published_at, editor_updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'PEPMAKE Research Team', ?,
                    CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END, CURRENT_TIMESTAMP)
                RETURNING *
            `).bind(...values, keywords, publish, publish).first();
        return article ? jsonResponse({ article }) : errorResponse('找不到这篇文章。', 404);
    } catch (error) {
        if (/UNIQUE constraint failed: articles.slug|article slug reserved/.test(error.message)) {
            return errorResponse('这个 URL 别名已被使用。', 409);
        }
        console.error('[Article editor]', error);
        return errorResponse('保存失败，请重试。', 500);
    }
}
