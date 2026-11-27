import { useEffect, useMemo, useRef } from 'react';
import { localizedArticlePath } from '../config/locales';

const STATUS_TEXT = {
    queued: '排队中',
    translating: '正在生成并校验',
    ready: '正在提交',
    published: '已发布',
    failed: '本批未发布，线上保留原版本',
    cancelled: '已取消',
};

const ITEM_TEXT = {
    pending: '待处理',
    running: '生成中',
    verified: '已校验',
    published: '已发布',
    failed: '失败',
};

/** Blocking progress dialog for the English-only publication queue. */
export default function PublicationDialog({
    publication, publicationId, busy, onBackground, onRetry, onCancel, onDownload,
}) {
    const panelRef = useRef(null);
    const status = publication?.status || 'queued';
    const running = ['queued', 'ready', 'translating'].includes(status);
    const totals = useMemo(() => {
        if (!publication) return { items: 0, done: 0, failed: 0 };
        return {
            items: publication.items.length,
            done: publication.items.filter(item => item.complete).length,
            failed: publication.items.filter(item => item.errorInfo).length,
        };
    }, [publication]);
    const percent = totals.items ? Math.round(totals.done / totals.items * 100) : 0;
    const publishedSlugs = publication ? Array.from(new Set(publication.items.map(item => item.slug))) : [];

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const node = panelRef.current;
        const focusable = node?.querySelector('button:not([disabled]), a[href]');
        focusable?.focus();
        const onKey = event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                if (!running) onBackground();
            }
            if (event.key !== 'Tab' || !node) return;
            const nodes = [...node.querySelectorAll('button:not([disabled]), a[href]')];
            if (!nodes.length) return;
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKey);
        };
    }, [running, onBackground]);

    return (
        <div className="publication-dialog-overlay">
            <section className="publication-dialog" role="dialog" aria-modal="true"
                aria-labelledby="publication-dialog-title" ref={panelRef} lang="zh-CN">
                <header className="publication-dialog-head">
                    <div>
                        <h2 id="publication-dialog-title">发布任务进度</h2>
                        <p className="publication-dialog-meta">
                            {publicationId ? '任务 ' + publicationId.slice(0, 8) : '准备中'} · {STATUS_TEXT[status] || status}
                        </p>
                    </div>
                    <button type="button" className="publication-dialog-x" aria-label="关闭进度弹框"
                        disabled={running} onClick={onBackground}>×</button>
                </header>

                <div className="publication-dialog-progress" aria-live="polite">
                    <div className="publication-dialog-bar" role="progressbar" aria-valuemin={0} aria-valuemax={totals.items}
                        aria-valuenow={totals.done} aria-label="英文内容校验进度">
                        <span style={{ width: percent + '%' }} />
                    </div>
                    <p>{totals.done} / {totals.items} 项已校验{totals.failed ? ' · ' + totals.failed + ' 项失败' : ''} · {percent}%</p>
                </div>

                {!publication && <p className="publication-dialog-empty">正在读取任务状态…</p>}

                {publication && <ul className="publication-dialog-items">
                    {publication.items.map(item => {
                        const state = item.errorInfo ? 'failed' : item.complete
                            ? (status === 'published' ? 'published' : 'verified')
                            : item.processing ? 'running' : 'pending';
                        return (
                            <li key={item.slug + item.locale} className={'publication-item is-' + state}>
                                <span className="publication-item-slug">{item.slug}</span>
                                <span className="publication-item-locale">EN</span>
                                <span className="publication-item-state">{ITEM_TEXT[state]}</span>
                                {item.errorInfo && (
                                    <div className="publication-item-error">
                                        <strong>{item.errorInfo.code}</strong> {item.errorInfo.message}
                                        {item.errorInfo.attempts != null && (
                                            <span> · 已尝试 {item.errorInfo.attempts} 次{item.errorInfo.code === 'LEGACY' ? '（旧记录，可直接重试）' : ''}</span>
                                        )}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>}

                {status === 'published' && (
                    <div className="publication-dialog-links">
                        {publishedSlugs.map(slug => (
                            <p key={slug}>
                                <a href={localizedArticlePath('en', slug)} target="_blank" rel="noreferrer">英文文章</a>
                                <span>/blog/{slug}</span>
                            </p>
                        ))}
                    </div>
                )}

                {publication?.error && <p role="alert" className="publication-dialog-error">{publication.error}</p>}

                <footer className="publication-dialog-actions">
                    {status === 'failed' && (
                        <>
                            <button type="button" className="btn btn-primary" disabled={busy} onClick={onRetry}>重试失败项</button>
                            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => onRetry('all')}>全部重试</button>
                        </>
                    )}
                    {status === 'published' && (
                        <button type="button" className="btn btn-outline" disabled={busy} onClick={onDownload}>下载 Markdown</button>
                    )}
                    {running && <button type="button" className="btn btn-outline" disabled={busy} onClick={onCancel}>取消任务</button>}
                    <button type="button" className="btn btn-outline" onClick={onBackground}>
                        {running ? '关闭并后台运行' : '关闭'}
                    </button>
                </footer>
            </section>
        </div>
    );
}
