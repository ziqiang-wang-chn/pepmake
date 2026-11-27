import { preparePublicationExcerpt, publicationProgress, translatePublicationItem } from '../functions/_utils/article-publication.js';

export default {
    async scheduled(_controller, env) {
        if (env.ARTICLE_PUBLICATION_ENDPOINT) {
            if (!env.ARTICLE_PUBLICATION_TOKEN) throw new Error('Publication trigger token is missing');
            try {
                const response = await fetch(env.ARTICLE_PUBLICATION_ENDPOINT, {
                    method: 'POST',
                    headers: { Authorization: 'Bearer ' + env.ARTICLE_PUBLICATION_TOKEN },
                    redirect: 'manual',
                });
                if (!response.ok) throw new Error('Publication trigger HTTP ' + response.status);
            } catch (error) {
                await env.DB.prepare(`UPDATE article_publications SET error = ?
                    WHERE status = 'queued' AND lease_until < unixepoch()`)
                    .bind('后台触发失败，等待下一次尝试。' + error.message).run();
                throw error;
            }
            return;
        }
        await runArticlePublication(env);
    },
};

const LOCALE_PRIORITY = ['en', 'es', 'pt', 'fr', 'de'];

/** Pick the next work items: one language per article first, so no locale starves. */
function nextBatch(items) {
    const order = [];
    const seen = new Set();
    for (const item of items) {
        if (!seen.has(item.slug)) { seen.add(item.slug); order.push(item.slug); }
    }
    const queue = [];
    for (const slug of order) {
        const pendingForSlug = items.filter(item => item.slug === slug && !item.complete && !item.errorInfo);
        for (const locale of LOCALE_PRIORITY) {
            const match = pendingForSlug.find(item => item.locale === locale);
            if (match) queue.push(match);
        }
    }
    // A single article has five locales; run them together so one post finishes
    // in one tick instead of five minutes.
    return queue.slice(0, 5);
}

async function pool(items, limit) {
    const queue = [...items];
    const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
        while (queue.length) {
            const item = queue.shift();
            await item();
        }
    });
    await Promise.all(workers);
}

async function isCancelled(env, id) {
    const row = await env.DB.prepare('SELECT status FROM article_publications WHERE id = ?').bind(id).first();
    return !row || row.status === 'cancelled';
}


export async function runArticlePublication(env) {
    const publication = await env.DB.prepare(`UPDATE article_publications SET lease_until = unixepoch() + 300, error = NULL
        WHERE id = (SELECT id FROM article_publications WHERE status IN ('queued', 'ready')
            AND lease_until < unixepoch() ORDER BY created_at LIMIT 1)
        RETURNING id`).first();
    if (!publication) return;
    const { id } = publication;
    try {
        const current = await env.DB.prepare('SELECT status FROM article_publications WHERE id = ?').bind(id).first();
        if (!current || current.status === 'cancelled') return;
        const { items } = await publicationProgress(env.DB, id);
        if (await isCancelled(env, id)) return;
        const next = nextBatch(items);
        if (!next.length) {
            const failed = items.filter(item => item.errorInfo);
            if (failed.length) {
                const summary = failed.slice(0, 6)
                    .map(item => item.locale.toUpperCase() + ' · ' + item.slug + ' · ' + item.errorInfo.code)
                    .join('；');
                await env.DB.prepare("UPDATE article_publications SET status = 'failed', error = ? WHERE id = ? AND status <> 'published'")
                    .bind(failed.length + ' 个译文未通过校验（可只重试失败项）：' + summary, id).run();
                return;
            }
            await env.DB.prepare("UPDATE article_publications SET status = 'ready' WHERE id = ? AND status = 'queued'").bind(id).run();
            await env.DB.prepare("UPDATE article_publications SET status = 'published' WHERE id = ? AND status = 'ready'").bind(id).run();
            return;
        }
        // One batch per scheduled run, same cadence as before: keeps each Worker
        // invocation short and makes the queue resumable after any interruption.
        const excerpts = await Promise.allSettled([...new Set(next.map(item => item.slug))]
            .map(slug => preparePublicationExcerpt(env, id, slug)));
        const failedExcerpt = excerpts.find(result => result.status === 'rejected');
        if (failedExcerpt) throw failedExcerpt.reason;
        if (await isCancelled(env, id)) return;
        await pool(next.map(item => () => translatePublicationItem(env, id, item.slug, item.locale)), 3);
        if (await isCancelled(env, id)) return;
    } catch (error) {
        await env.DB.prepare("UPDATE article_publications SET status = 'failed', error = ? WHERE id = ? AND status <> 'published'")
            .bind(error.message, id).run();
    } finally {
        await env.DB.prepare('UPDATE article_publications SET lease_until = 0 WHERE id = ?').bind(id).run();
    }
}
