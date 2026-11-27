import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import SimpleMarkdownRenderer from '../components/SimpleMarkdownRenderer';
import PublicationDialog from '../components/PublicationDialog';
import { articleImageUrl, isArticleR2Image } from '../data/articleImages';
import { downloadArticleImportTemplate, downloadArticleVersions, readArticleBatch } from '../data/articleImport.js';
import '../styles/pages/blog.css';
import '../styles/pages/article-editor.css';

const previewKey = 'blogadm-preview';
const sessionKey = 'pepmake_blog_admin_token';
const articlesPerPage = 10;
const publicationKey = 'pepmake_article_publication';

function uploadArticleData(body, onProgress, isCover = false) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/pepadm' + (isCover ? '?action=upload-cover' : ''));
        xhr.setRequestHeader('Content-Type', isCover ? 'image/webp' : 'application/json');
        xhr.setRequestHeader('Authorization', 'Bearer ' + sessionStorage.getItem(sessionKey));
        xhr.responseType = 'json';
        xhr.upload.onprogress = event => {
            if (event.lengthComputable) onProgress(event.loaded / event.total);
        };
        xhr.upload.onload = () => onProgress(1);
        xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.response) :
            reject(new Error(xhr.response?.error || '上传未通过，请检查文件与登录状态。'));
        xhr.onerror = () => reject(new TypeError('上传连接中断。'));
        xhr.send(isCover ? body : JSON.stringify(body));
    });
}

const empty = {
    title: '', content: '', cover_image: '', cover_alt: '', search_description: '',
    seo_title: '', seo_keywords: '', slug: '', related_products: '', indexable: true,
};

function ArticleCoverField({ value, alt, onSelect, uploading }) {
    const cover = articleImageUrl(value.trim());
    const isValid = isArticleR2Image(cover);
    return (
        <div className="article-editor-cover">
            <label>
                {uploading ? '正在上传封面…' : '选择封面图'}
                <input type="file" accept=".webp,image/webp" aria-describedby="article-cover-help"
                    onChange={event => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) onSelect(file);
                    }} />
            </label>
            <small id="article-cover-help">请从本地选择 WebP 文件，最大 5 MB。上传后自动设为当前文章封面。</small>
            {isValid && <img src={cover} alt={alt || '文章封面预览'} />}
        </div>
    );
}

async function requestArticle(query = '', options) {
    const headers = new Headers(options?.headers);
    const token = sessionStorage.getItem(sessionKey);
    if (token) headers.set('Authorization', 'Bearer ' + token);
    const response = await fetch('/api/pepadm' + query, { ...options, headers });
    if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('文章接口未返回 JSON。请通过本地 Cloudflare Pages 打开后台，或检查文章 API 是否已启动。');
    }
    const data = await response.json();
    if (response.status === 401 && query !== '?action=login') {
        sessionStorage.removeItem(sessionKey);
        throw new Error('登录已过期。请刷新页面重新登录，刷新前可复制未保存的内容。');
    }
    if (!response.ok) throw new Error(data.error || '文章请求失败，请重试。');
    return data;
}

export default function ArticleEditor() {
    const [authenticated, setAuthenticated] = useState(() => Boolean(sessionStorage.getItem(sessionKey)));
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loggingIn, setLoggingIn] = useState(false);

    async function login(event) {
        event.preventDefault();
        setLoggingIn(true);
        setLoginError('');
        try {
            const { token } = await requestArticle('?action=login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });
            sessionStorage.setItem(sessionKey, token);
            setPassword('');
            setAuthenticated(true);
        } catch (problem) {
            setLoginError(problem.message);
        } finally {
            setLoggingIn(false);
        }
    }

    if (authenticated) return <ArticleWorkspace onLogout={() => {
        sessionStorage.removeItem(sessionKey);
        setAuthenticated(false);
    }} />;

    return (
        <section className="section-container section-y" lang="zh-CN">
            <Helmet><title>文章后台登录 | PEPMAKE</title><meta name="robots" content="noindex" /></Helmet>
            <form className="card article-editor-form article-editor-login" onSubmit={login}>
                <h1>文章后台登录</h1>
                <label>密码
                    <input type="password" autoComplete="current-password" value={password}
                        onChange={event => setPassword(event.target.value)} required disabled={loggingIn} />
                </label>
                {loginError && <p role="alert">{loginError}</p>}
                <button className="btn btn-primary" disabled={loggingIn}>{loggingIn ? '正在登录…' : '登录'}</button>
            </form>
        </section>
    );
}

function ArticleWorkspace({ onLogout }) {
    const [articles, setArticles] = useState([]);
    const [search, setSearch] = useState('');
    const [requestedPage, setPage] = useState(1);
    const [listLoaded, setListLoaded] = useState(false);
    const [listLoading, setListLoading] = useState(true);
    const [listError, setListError] = useState('');
    const [draft, set草稿] = useState(empty);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const setField = (field, value) => set草稿(previous => ({ ...previous, [field]: value }));
    const [publicationId, setPublicationId] = useState(() => localStorage.getItem(publicationKey));
    const [pollVersion, refreshPublication] = useState(0);
    const [publication, setPublication] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogDismissed, setDialogDismissed] = useState(false);
    const [submittingPublication, setSubmittingPublication] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(null);
    const [batchPreview, setBatchPreview] = useState(null);
    const [jobHistory, setJobHistory] = useState([]);
    const [gaps, setGaps] = useState(null);
    const [gapBusy, setGapBusy] = useState(false);

    async function loadJobHistory() {
        try {
            const { publications } = await requestArticle('?publications');
            setJobHistory(publications);
        } catch (problem) { setError(problem.message); }
    }

    async function scanTranslationGaps() {
        setGapBusy(true);
        try {
            const { gaps: report } = await requestArticle('?translation-gaps');
            setGaps(report);
            setMessage('扫描完成：' + report.totals.incomplete + ' 篇文章存在缺译，共 ' + report.totals.missingTranslations + ' 条缺口。');
        } catch (problem) { setError(problem.message); }
        finally { setGapBusy(false); }
    }

    async function backfillMissingTranslations(limit = 5) {
        setGapBusy(true);
        try {
            const result = await requestArticle('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'backfill-translations', limit }),
            });
            if (result.gaps) setGaps(result.gaps);
            setMessage('补译完成：成功 ' + result.done.length + ' 条，失败 ' + result.failed.length + ' 条，剩余 ' + result.remaining + ' 条。');
            if (result.failed.length) setError(result.failed.map(item => item.slug + ' / ' + item.locale + '：' + item.error).join('；'));
        } catch (problem) { setError(problem.message); }
        finally { setGapBusy(false); }
    }

    useEffect(() => {
        if (!publicationId) return;
        let cancelled = false;
        let timer;
        async function poll() {
            try {
                const { publication: current } = await requestArticle('?publication=' + encodeURIComponent(publicationId));
                if (cancelled) return;
                setPublication(current);
                if (current.status === 'published') await refreshList();
                if (['published', 'failed'].includes(current.status)) {
                    setSubmittingPublication(false);
                    return;
                }
            } catch (problem) {
                if (!cancelled) setError(problem.message);
            }
            if (!cancelled) timer = setTimeout(poll, 3000);
        }
        poll();
        return () => { cancelled = true; clearTimeout(timer); };
    }, [publicationId, pollVersion]);

    // Reopen the dialog automatically when a queued/running task is picked up again
    // (fresh submit, page reload, or returning from the "background" state).
    useEffect(() => {
        if (!publication || dialogDismissed) return;
        if (['queued', 'ready', 'translating', 'failed'].includes(publication.status)) setDialogOpen(true);
    }, [publication, dialogDismissed]);

    const publicationRunning = Boolean(publication && ['queued', 'ready', 'translating'].includes(publication.status));
    const publishLocked = busy || publicationRunning || submittingPublication;

    async function downloadVersions() {
        try {
            const { versions } = await requestArticle('?export=' + encodeURIComponent(publicationId));
            downloadArticleVersions(versions);
        } catch (problem) { setError(problem.message); }
    }

    async function retryPublication(scope = 'failed') {
        setBusy(true);
        setError('');
        try {
            const { publicationId: id } = await requestArticle('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'retry-publication', id: publicationId, scope }),
            });
            setPublication(current => ({ ...current, status: 'queued', error: null }));
            setPublicationId(id);
            setDialogDismissed(false);
            refreshPublication(version => version + 1);
        } catch (problem) { setError(problem.message); }
        finally { setBusy(false); }
    }

    async function cancelPublication() {
        if (!window.confirm('取消后本批不会发布，已完成的其他语言译文保留在任务里。确定取消吗？')) return;
        setBusy(true);
        setError('');
        try {
            await requestArticle('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'cancel-publication', id: publicationId }),
            });
            setPublication(current => ({ ...current, status: 'cancelled', error: '已人工取消' }));
        } catch (problem) { setError(problem.message); }
        finally { setBusy(false); }
    }

    async function submitPublication(body) {
        const id = crypto.randomUUID();
        setUploadProgress(0);
        setSubmittingPublication(true);
        setDialogDismissed(false);
        setDialogOpen(true);
        try {
            try {
                const result = await uploadArticleData({ ...body, publicationId: id }, setUploadProgress);
                if (result?.publicationId && result.publicationId !== id) {
                    localStorage.setItem(publicationKey, result.publicationId);
                    setPublication(null);
                    setPublicationId(result.publicationId);
                    return;
                }
            } catch (problem) {
                if (!(problem instanceof TypeError)) throw problem;
                try {
                    await requestArticle('?publication=' + encodeURIComponent(id));
                } catch {
                    throw new Error('提交连接中断。可在任务弹框里检查本次是否已受理。');
                }
            }
            localStorage.setItem(publicationKey, id);
            setPublication(null);
            setPublicationId(id);
        } finally {
            setUploadProgress(null);
            setSubmittingPublication(false);
        }
    }

    async function importBatch(file) {
        if (!file) return;
        setBusy(true);
        setError('');
        try {
            setBatchPreview(null);
            const records = await readArticleBatch(file);
            if (!Array.isArray(records) || records.length < 1 || records.length > 20 ||
                records.some(record => !record?.title || !record?.slug || !record?.content)) {
                throw new Error('每个批次须有 1 至 20 篇文章，每篇必填标题、别名和正文。');
            }
            setUploadProgress(0);
            await uploadArticleData({ action: 'validate-batch', articles: records }, setUploadProgress);
            setBatchPreview(records);
        } catch (problem) {
            setError(problem.message);
        } finally {
            setUploadProgress(null);
            setBusy(false);
        }
    }

    async function refreshList() {
        setListLoading(true);
        setListError('');
        try {
            const { articles: records } = await requestArticle();
            if (!Array.isArray(records)) throw new Error('文章接口未返回有效列表。');
            setArticles(records);
            setListLoaded(true);
        } catch (problem) {
            setListError(problem.message);
        } finally {
            setListLoading(false);
        }
    }

    useEffect(() => {
        refreshList();
    }, []);

    function load(article) {
        const fields = Object.fromEntries(Object.keys(empty).map(key => [key, article[key] ?? empty[key]]));
        set草稿({ ...article, ...fields, indexable: fields.indexable !== 0 });
    }

    async function edit(id) {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            load((await requestArticle('?id=' + id)).article);
        } catch (problem) {
            setError(problem.message);
        } finally {
            setBusy(false);
        }
    }

    async function uploadCover(file) {
        setError('');
        setMessage('');
        if (!/\.webp$/i.test(file.name)) {
            setError('请先将图片转换为 WebP，再选择文件上传。');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError('封面图片不得超过 5 MB。');
            return;
        }
        setBusy(true);
        setUploading(true);
        setUploadProgress(0);
        try {
            const { cover_image } = await uploadArticleData(file, setUploadProgress, true);
            setField('cover_image', cover_image);
            setMessage('封面已上传并关联到当前编辑内容。保存或发布文章后生效。');
        } catch (problem) {
            setError(problem.message);
        } finally {
            setUploadProgress(null);
            setUploading(false);
            setBusy(false);
        }
    }

    async function save(event) {
        event.preventDefault();
        const action = event.nativeEvent.submitter?.value || 'save';
        setBusy(true);
        setError('');
        setMessage('');
        try {
            if (action === 'publish') {
                await submitPublication({ ...draft, action });
                return;
            }
            const { article } = await requestArticle('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...draft, action }),
            });
            load(article);
            setMessage(article.is_published ? '已保存发布内容。' : '草稿已保存。');
            await refreshList();
        } catch (problem) {
            setError(problem.message);
        } finally {
            setBusy(false);
        }
    }

    async function remove() {
        if (!draft.id) return;
        const label = draft.title.trim() || '这篇未命名文章';
        if (!window.confirm(`确定删除《${label}》吗？删除后无法恢复，文章链接会立即失效。`)) return;
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const { message: result } = await requestArticle('', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete', id: draft.id }),
            });
            load(empty);
            setMessage(result || '文章已删除。');
            await refreshList();
        } catch (problem) {
            setError(problem.message);
        } finally {
            setBusy(false);
        }
    }

    const input = (field, label, { required = false, help } = {}) => (
        <label>{label}
            {help && <small id={field + '-help'}>{help}</small>}
            <input required={required} value={draft[field]} aria-describedby={help ? field + '-help' : undefined}
                onChange={event => setField(field, event.target.value)} />
        </label>
    );
    function openPreview() {
        try {
            sessionStorage.setItem(previewKey, JSON.stringify({
                title: draft.title, content: draft.content, cover_image: draft.cover_image, cover_alt: draft.cover_alt,
            }));
            const tab = window.open(window.location.pathname.replace(/\/$/, '') + '/preview', '_blank');
            if (!tab) throw new Error();
            tab.opener = null;
            setError('');
        } catch {
            setError('无法打开预览，请允许此站点打开新标签页后重试。');
        }
    }

    const query = search.trim().toLowerCase();
    const matchingArticles = articles.filter(article =>
        [article.title, article.slug].some(value => value?.toLowerCase().includes(query))
    );
    const pageCount = Math.max(1, Math.ceil(matchingArticles.length / articlesPerPage));
    const page = Math.min(requestedPage, pageCount);
    const pageStart = (page - 1) * articlesPerPage;
    const visibleArticles = matchingArticles.slice(pageStart, pageStart + articlesPerPage);

    return (
        <>
            <Helmet><title>文章管理 | PEPMAKE</title><meta name="robots" content="noindex" /></Helmet>
            <section lang="zh-CN" className="section-container section-y article-editor">
                <aside className="card article-editor-list">
                    <h2>历史文章</h2>
                    <button type="button" onClick={downloadArticleImportTemplate}>下载批量上传模板</button>
                    <label>批量上传并发布
                        <input type="file" accept=".zip,.json,application/zip,application/json" disabled={busy}
                            onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; importBatch(file); }} />
                    </label>
                    {batchPreview && <div>
                        <p>{batchPreview.length} 篇英文文章通过预检</p>
                        <ul>{batchPreview.map((item, index) => <li key={index}>{item.title} · {item.slug}</li>)}</ul>
                        <button type="button" disabled={busy} onClick={async () => {
                            setBusy(true);
                            setError('');
                            try {
                                await submitPublication({ action: 'publish-batch', articles: batchPreview });
                                setBatchPreview(null);
                            } catch (problem) { setError(problem.message); }
                            finally { setBusy(false); }
                        }}>确认整批发布</button>
                        <button type="button" disabled={busy} onClick={() => setBatchPreview(null)}>取消导入</button>
                    </div>}
                    {uploadProgress !== null && <p role="status">{uploadProgress < 1 ? '上传 ' + Math.floor(uploadProgress * 100) + '%' : uploading ? '封面已上传，正在保存…' : '文件已上传，正在预检…'}</p>}
                    <details onToggle={event => { if (event.currentTarget.open) loadJobHistory(); }}>
                        <summary>最近发布任务</summary>
                        <ul>{jobHistory.map(job => <li key={job.id}>
                            <button type="button" onClick={() => {
                                localStorage.setItem(publicationKey, job.id);
                                setPublication(null);
                                setPublicationId(job.id);
                                refreshPublication(version => version + 1);
                            }}>{job.created_at} · {job.id.slice(0, 8)}</button>
                        </li>)}</ul>
                    </details>
                    <details onToggle={event => { if (event.currentTarget.open && !gaps) scanTranslationGaps(); }}>
                        <summary>历史文章补译</summary>
                        {gapBusy && <p role="status">正在处理…</p>}
                        {gaps && <p>已发布 {gaps.totals.articles} 篇 · 译文完整 {gaps.totals.complete} 篇 · 缺译 {gaps.totals.missingTranslations} 条 · 早于英文更新 {gaps.totals.staleTranslations} 条</p>}
                        <button type="button" disabled={gapBusy} onClick={scanTranslationGaps}>重新扫描缺译文章</button>
                        <button type="button" disabled={gapBusy} onClick={() => backfillMissingTranslations(5)}>补译 5 条</button>
                        <button type="button" disabled={gapBusy} onClick={() => backfillMissingTranslations(20)}>补译 20 条</button>
                        {gaps?.articles.length > 0 && <ul>{gaps.articles.slice(0, 8).map(item => <li key={item.id}>
                            {item.slug} · 缺 {item.missing.join('/') || '—'}{item.stale.length ? ' · 早于英文更新 ' + item.stale.join('/') : ''}
                        </li>)}</ul>}
                        {gaps?.articles.length > 8 && <p>其余 {gaps.articles.length - 8} 篇见报告文件 reports/article-translation-gaps.json。</p>}
                    </details>
                    {publicationId && !dialogOpen && (
                        <button type="button" className="article-editor-taskbar" onClick={() => {
                            setDialogDismissed(false);
                            setDialogOpen(true);
                        }}>
                            {publicationRunning ? '发布任务进行中：' : publication?.status === 'failed' ? '发布失败，待处理：' : '查看最近任务：'}
                            {publication
                                ? `${publication.items.filter(item => item.complete).length}/${publication.items.length} 项`
                                : '读取中…'}
                            <span>打开进度弹框</span>
                        </button>
                    )}
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={onLogout}>退出登录</button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => {
                        load(empty);
                        setError('');
                        setMessage('');
                    }}>新建文章</button>
                    <label className="article-editor-search">
                        搜索文章
                        <input type="search" className="form-input" value={search}
                            placeholder="输入标题或 URL 标识"
                            onChange={event => {
                                setSearch(event.target.value);
                                setPage(1);
                            }} />
                    </label>
                    <div className="article-editor-history" role="region" aria-label="历史文章" tabIndex={0}>
                        {listLoading && <span role="status">正在加载文章…</span>}
                        {listError && <p role="alert">{listError}</p>}
                        {listError && (
                            <button type="button" className="btn btn-outline btn-sm" disabled={listLoading || busy}
                                onClick={refreshList}>重新加载</button>
                        )}
                        {listLoaded && !listLoading && !listError && !visibleArticles.length && (
                            <span>{query ? '没有找到匹配的文章。' : '暂无文章。'}</span>
                        )}
                        {visibleArticles.map(article => (
                            <button key={article.id} type="button" className="article-editor-item" disabled={busy}
                                aria-current={draft.id === article.id ? 'true' : undefined} onClick={() => edit(article.id)}>
                                {article.title}<small>{article.is_published ? '已发布' : '草稿'}</small>
                            </button>
                        ))}
                    </div>
                    {listLoaded && matchingArticles.length > 0 && (
                        <nav className="article-editor-pagination" aria-label="文章列表分页">
                            <span role="status">共 {matchingArticles.length} 篇 · 第 {page} / {pageCount} 页</span>
                            {pageCount > 1 && (
                                <div className="article-editor-page-buttons">
                                    <button type="button" className="btn btn-outline btn-sm" disabled={page === 1}
                                        onClick={() => setPage(page - 1)}>上一页</button>
                                    <button type="button" className="btn btn-outline btn-sm" disabled={page === pageCount}
                                        onClick={() => setPage(page + 1)}>下一页</button>
                                </div>
                            )}
                        </nav>
                    )}
                </aside>
                <form className="card article-editor-form" onSubmit={save}>
                    <fieldset disabled={busy}>
                        {input('title', '文章标题', { required: true, help: '显示在 Research 列表卡片和文章正文顶部（<h1>），也是 SEO 标题的默认值。' })}
                        <ArticleCoverField value={draft.cover_image ?? ''} alt={draft.cover_alt}
                            onSelect={uploadCover} uploading={uploading} />
                        {input('cover_alt', '封面替代文本', { help: '供屏幕阅读器读取，也用于描述封面图片的内容。' })}
                        <label>正文（Markdown）
                            <textarea rows={16} value={draft.content} onChange={event => setField('content', event.target.value)} />
                            <input type="file" aria-label="导入单篇 Markdown" accept=".md,.markdown,text/markdown" onChange={async event => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                if (!file) return;
                                try {
                                    const content = await file.text();
                                    if (content.length > 48000) throw new Error('正文不得超过 48000 字符。');
                                    setField('content', content);
                                } catch (problem) { setError(problem.message); }
                            }} />
                        </label>
                        <div className="article-editor-actions">
                            <button className="btn btn-outline" type="button" onClick={openPreview}>预览文章</button>
                        </div>
                        {input('related_products', '关联产品（用英文逗号分隔）')}
                        <fieldset className="article-editor-seo">
                            <legend>SEO 设置</legend>
                            {input('seo_title', 'SEO 标题', { help: '写入 <title>、og:title 和 twitter:title，用于浏览器标签页、搜索结果标题参考和分享预览。留空时使用文章标题，系统会自动追加品牌后缀。' })}
                            <label>搜索描述
                                <small id="search-description-help">写入 meta description、og:description 和 twitter:description，也显示在 Research 列表卡片中。留空时使用原有文章摘要。</small>
                                <textarea rows={3} value={draft.search_description} aria-describedby="search-description-help"
                                onChange={event => setField('search_description', event.target.value)} /></label>
                            {input('seo_keywords', '关键词（Keywords）', { help: '用英文逗号分隔，写入文章 HTML 的 meta keywords。留空时省略该标签。' })}
                            {input('slug', 'URL 别名', { help: '用于文章链接 /blog/别名。留空时根据标题生成，发布后修改会将旧链接跳转到新地址。' })}
                            <div>
                                <label className="article-editor-check"><input type="checkbox" checked={draft.indexable}
                                    aria-describedby="indexable-help"
                                    onChange={event => setField('indexable', event.target.checked)} /> 允许搜索引擎索引</label>
                                <small id="indexable-help">关闭后，已发布文章仍可在站内访问。页面会输出 noindex，并从站点地图移除。</small>
                            </div>
                        </fieldset>
                        {draft.published_at && <p>发布时间 <time dateTime={draft.published_at}>{draft.published_at}</time></p>}
                        <div className="article-editor-actions">
                            {!draft.is_published && <button className="btn btn-outline" type="submit" value="save">保存草稿</button>}
                            <button className="btn btn-primary" type="submit" value="publish" disabled={publishLocked}>
                                {publicationRunning ? '正在发布…' : '提交五语发布（生成 ES / PT / FR / DE 译文）'}
                            </button>
                            {!!draft.is_published && <a href={'/blog/' + encodeURIComponent(draft.slug)} className="btn btn-primary">查看文章</a>}
                            {!!draft.id && <button className="btn btn-outline article-editor-delete" type="button" onClick={remove}>删除文章</button>}
                        </div>
                    </fieldset>
                    {message && <p role="status">{message}</p>}
                    {error && <p role="alert">{error}</p>}
                </form>
            </section>
            {dialogOpen && (
                <PublicationDialog
                    publication={publication}
                    publicationId={publicationId}
                    busy={busy}
                    onBackground={() => { setDialogOpen(false); setDialogDismissed(true); }}
                    onRetry={retryPublication}
                    onCancel={cancelPublication}
                    onDownload={downloadVersions}
                />
            )}
        </>
    );
}

export function ArticlePreview() {
    const [draft] = useState(() => {
        try {
            return JSON.parse(sessionStorage.getItem(previewKey));
        } catch {
            return null;
        }
    });
    const cover = articleImageUrl(draft?.cover_image?.trim());
    return (
        <>
            <Helmet><title>文章预览 | PEPMAKE</title><meta name="robots" content="noindex" /></Helmet>
            {draft ? (
                <>
                    <section className="page-hero"><div className="section-container">
                        <h1 className="page-title">{draft.title || '未命名文章'}</h1>
                    </div></section>
                    <section className="section-y"><div className="section-container article-editor-preview">
                        {cover && isArticleR2Image(cover) && <img className="article-card-cover" src={cover} alt={draft.cover_alt} />}
                        <article className="markdown-article-body prose"><SimpleMarkdownRenderer content={draft.content} /></article>
                    </div></section>
                </>
            ) : <p lang="zh-CN" className="section-container section-y">暂无预览内容，请从文章编辑页打开预览。</p>}
        </>
    );
}
