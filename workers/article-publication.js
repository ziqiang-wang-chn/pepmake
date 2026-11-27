import { preparePublicationExcerpt, publicationProgress } from '../functions/_utils/article-publication.js';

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

async function isCancelled(env, id) {
    const row = await env.DB.prepare('SELECT status FROM article_publications WHERE id = ?').bind(id).first();
    return !row || row.status === 'cancelled';
}

/**
 * English-only publication: validate the staged article, generate a missing
 * excerpt, then commit it. There are no translation items to schedule.
 */
export async function runArticlePublication(env) {
    const publication = await env.DB.prepare(`UPDATE article_publications SET lease_until = unixepoch() + 300, error = NULL
        WHERE id = (SELECT id FROM article_publications WHERE status IN ('queued', 'ready')
            AND lease_until < unixepoch() ORDER BY created_at LIMIT 1)
        RETURNING id`).first();
    if (!publication) return;
    const { id } = publication;
    try {
        if (await isCancelled(env, id)) return;
        const { items } = await publicationProgress(env.DB, id);

        const failed = items.filter(item => item.errorInfo);
        if (failed.length) {
            const summary = failed.slice(0, 6)
                .map(item => item.slug + ' · ' + item.errorInfo.code)
                .join('；');
            await env.DB.prepare("UPDATE article_publications SET status = 'failed', error = ? WHERE id = ? AND status <> 'published'")
                .bind(failed.length + ' 篇文章未通过校验（可只重试失败项）：' + summary, id).run();
            return;
        }

        await Promise.all(items.map(item => preparePublicationExcerpt(env, id, item.slug)));
        if (await isCancelled(env, id)) return;

        await env.DB.prepare("UPDATE article_publications SET status = 'ready' WHERE id = ? AND status = 'queued'").bind(id).run();
        await env.DB.prepare("UPDATE article_publications SET status = 'published' WHERE id = ? AND status = 'ready'").bind(id).run();
    } catch (error) {
        await env.DB.prepare("UPDATE article_publications SET status = 'failed', error = ? WHERE id = ? AND status <> 'published'")
            .bind(error.message, id).run();
    } finally {
        await env.DB.prepare('UPDATE article_publications SET lease_until = 0 WHERE id = ?').bind(id).run();
    }
}
