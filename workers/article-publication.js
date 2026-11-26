import { publicationProgress, translatePublicationItem } from '../functions/_utils/article-publication.js';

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

export async function runArticlePublication(env) {
        const publication = await env.DB.prepare(`UPDATE article_publications SET lease_until = unixepoch() + 300, error = NULL
            WHERE id = (SELECT id FROM article_publications WHERE status IN ('queued', 'ready')
                AND lease_until < unixepoch() ORDER BY created_at LIMIT 1)
            RETURNING id`).first();
        if (!publication) return;
        const { id } = publication;
        try {
            const { items } = await publicationProgress(env.DB, id);
            const pending = items.filter(item => !item.complete);
            const results = await Promise.allSettled(pending.slice(0, 3)
                .map(item => translatePublicationItem(env, id, item.slug, item.locale)));
            if (results.some(result => result.status === 'rejected')) {
                throw new Error('译文生成或校验失败，整批未发布。');
            }
            if (pending.length <= 3) {
                await env.DB.prepare("UPDATE article_publications SET status = 'ready' WHERE id = ? AND status = 'queued'").bind(id).run();
                await env.DB.prepare("UPDATE article_publications SET status = 'published' WHERE id = ? AND status = 'ready'").bind(id).run();
            }
        } catch (error) {
            await env.DB.prepare("UPDATE article_publications SET status = 'failed', error = ? WHERE id = ? AND status <> 'published'")
                .bind(error.message, id).run();
        } finally {
            await env.DB.prepare('UPDATE article_publications SET lease_until = 0 WHERE id = ?').bind(id).run();
        }
}
