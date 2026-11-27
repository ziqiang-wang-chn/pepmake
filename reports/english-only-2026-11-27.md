# 全站改为英文站（2026-11-27）

## 结果

- 前台只保留英文：语言切换器已移除，不再按浏览器语言跳转，所有页面只在无前缀路径提供。
- 旧 `/es`、`/pt`、`/fr`、`/de` 链接由边缘中间件 301 到对应英文路径；旧的 `/es/products/rt` 等别名也先归一到英文别名。
- 后台文章编辑只发布英文：删除“历史文章补译 / 扫描缺译 / 补译 5、20”入口，发布按钮改为“发布英文文章”，进度弹框只显示英文任务。
- 文章 API 只接受 `locale=en`，其他语言返回 404；预渲染、sitemap、hreflang 只输出英文 URL。
- 删除非英文内容文件：`src/i18n/{es,pt,fr,de}.js`、四份 `content/product-descriptions.<lang>.json`、`src/data/feedback-l10n.js`、`content/translation-glossary.json`。
- 词典与评价内容已收敛为英文字段；`content/category-meta.json` 只保留 `en`。

## 数据库

新增迁移 `sql/migrate-article-publication-en-only.sql`：

1. 删除 `article_translations` 全部译文行；
2. 删除发布队列中非 `en` 的 item；
3. 重建 `article_publication_commit` 触发器：每篇文章只要求 1 个英文 item，不再写入译文表。

生产迁移已执行（2026-11-27）：

```powershell
npx wrangler d1 execute pepmake-db --remote --file=sql/migrate-article-publication-en-only.sql
```

执行结果：删除 6 行 `article_translations` 与 44 条非英文队列 item，英文-only 触发器已重建。复查计数：`article_translations=0`、非英文 queue item=0、`article_publication_commit=1`。

部署分两步完成（build → 代码 deploy → 对线上预渲染 126 条路由 → 快照 deploy）。

## 验证

- `node --test scripts/test-article-publication.mjs`：2/2 通过（英文 staging、单触发器提交、API 英文返回、非英文 404、重复发布合并）。
- `npm run build`：通过（345 个模块）。
- 后端模块动态导入检查：通过。
- 本地预览（Playwright，浏览器语言设为 `es-MX`）：`/`、`/products`、`/blog`、`/feedback` 的 `<html lang>` 均为 `en`，语言切换器 0 个，`hreflang` 0 个。
- 中间件重定向手测：`/es/products?x=1` → `301 /products?x=1`，`/pt` → `301 /`。
- `public/sitemap.xml` 已重建为 126 个英文 URL，无 `hreflang`、无语言前缀。

## 生产复查

- 首页 bundle 为本次构建的 `assets/index-g2uxP3IX.js`。
- `/`、`/products`、`/products/bpc-157`、`/blog`、`/blog/what-are-peptides`、`/category/glp-1-research`、`/feedback`、`/faq`：`<html lang="en">`，`hreflang=0`，`lang-switcher=0`。
- `/api/articles?locale=en` 返回 200；`es/pt/fr/de` 均返回 404。
- `/es`、`/pt/products`、`/fr/blog`、`/de/faq` 均 301 到对应英文路径。
- 线上 sitemap：126 个 URL，语言前缀 0，`hreflang` 0。
- 构建产物中不再含“自动翻译 / 历史文章补译 / 其他语言译文 / 翻译任务”等后台文案。
- `dist/prerender` 下 `es/pt/fr/de` 旧语种快照目录已删除并重新部署；线上 `/prerender/es/...` 等路径均 404。

## 部署中修复的问题

首轮预渲染时 60 个产品详情页全部报 `detail title did not render`。原因是 `ProductResearchDetails.jsx` 删掉 `useI18n` 后仍残留 `if (lang !== 'en') return null`，`lang` 未定义导致组件抛错。删除该分支后重建，126 条路由全部预渲染成功并二次部署。

## 第二轮修复（2026-11-27，本地完成，未部署）

本轮根据二次审计继续收口；生产站点仍保持上一轮部署状态，未执行 `wrangler pages deploy`，也未对远程 D1 写入。

### 已修复

- 后台会话改为 24 小时：`admin/login.js` 与 `pepadm.js` 均签发 86400 秒 JWT；`Admin.jsx`、`ArticleEditor.jsx` 校验 `exp`，到期或接口返回 401 时清除 token 并直接回到登录界面。
- 菜单栏 Contact 去重：桌面只在 header actions 显示一次，移动抽屉保留一次；本地实测 1440px 与 390px 下可见 Contact 均为 1 个。
- 首页 partner 区只显示去重国家：API 不再返回 `name`，地图底部列表按国家去重；用 3 条含重复巴西的 mock 数据验证，输出为 `Brazil`、`United States`，弹窗不含客户姓名。
- 反馈展示与文案：新增 `src/lib/feedbackText.js`，兼容纯字符串/数组；首页 4 张卡标题、正文、图片 alt 均非空；`/feedback` 9 条标题、26 段正文、0 张缺 alt 图片；巴西案例恢复 4 段完整描述。
- 旧多语资源清收：`vite.config.js` 改为 `emptyOutDir: true`，`prerender.cjs` 会删除本轮未生成的旧快照；本地 build 后 `dist/assets` 47 个文件，旧 `i18n-8MgtlCtE.js`、西语 Shipping 文案、`lang-switcher` 均为 0 命中。
- 死代码清理：删除 `scripts/check-i18n.mjs`、旧 i18n 报告、`dispatches` 西语 alt、语言切换 CSS/词典键、西语 404 分支、未使用 locale exports；`translating` 状态引用全部收敛。
- 文章发布表结构收口：新增 `sql/migrate-article-publication-en-only-cleanup.sql`，删除 `article_translations`、把 queue item locale 收紧为 `en`、为 `article_publications.status` 增加 `cancelled`。本地 SQLite 与发布测试均已通过。

### 验证

- `npm run lint`：0 error（保留项目既有 warning）。
- `npm run build`：通过。
- `node --test scripts/test-article-publication.mjs`：2/2 通过。
- JWT 实测：新 token TTL 为 86400 秒；2 秒 token 在 1.2 秒后正确判定过期。
- 本地 UI 实测：首页反馈 4/4 有内容；地图国家去重；桌面/移动 Contact 各 1 个。

### 待部署后才生效

- 远程 D1 尚未执行 `migrate-article-publication-en-only-cleanup.sql`；当前生产表仍缺 `cancelled` 状态，取消任务在迁移前仍可能失败。
- 生产仍为旧 bundle `assets/index-g2uxP3IX.js`；新的 24 小时会话、Contact 去重、partner 国家化与反馈修复均在本地构建中，部署后才会出现在线上。

## 第三轮：生产 D1 迁移（2026-11-27）

用户确认先迁移数据库、暂不部署页面。执行前已将三张相关表导出到 `backups/pepmake-before-publication-cleanup-20261127.sql`，然后应用 `sql/migrate-article-publication-en-only-cleanup.sql`。

迁移结果：

- `article_publication_items.locale` 已收紧为 `CHECK (locale = 'en')`；
- `article_publications.status` 已包含 `cancelled`；
- `article_translations` 表已删除；
- `article_publication_commit` 触发器已按英文-only 版本重建；
- 数据保留：12 条 publication、12 条 item、0 条非英文 item、0 条孤儿 item；
- 状态保留：10 条 `failed`、2 条 `published`。

页面侧：本轮先迁移了 D1；随后只补齐并部署了预渲染快照，没有改动代码 bundle。线上首页仍引用 `assets/index-0qjtPhhe.js`，与本地最新构建同名。

## 第四轮：预渲染失败修复与快照恢复（2026-11-27）

用户执行部署时预渲染 126/126 全部失败，报错为 `Navigation ... is interrupted by another navigation` / `ERR_CONNECTION_CLOSED`。定位到本机 Windows 系统代理 `127.0.0.1:7897` 处于启用状态但代理进程已停止；Playwright 启动的 Chrome 默认走系统代理，因此所有页面和第三方请求都连接失败。curl 不走该代理，所以线上探测正常。

`scripts/prerender.cjs` 的修复：

- 默认给 Chrome 加 `--no-proxy-server`；需要走代理时设置 `PRERENDER_USE_PROXY=1`。
- `x-prerender-fresh` 只加在站内 document 请求上，不再污染 `static.cloudflareinsights.com` 等第三方请求，避免 CORS 预检失败。
- `page.goto` 改为 `domcontentloaded`，等待标题、文章、商品、分类内容的时间从 15 秒提高到 30 秒，默认并发从 4 降到 2。
- 空分类允许生成“无产品”快照，不再直接丢弃。
- `PRERENDER_BUILD` 改为包含所有快照内容的 hash；之前只 hash `index.html`，快照标题变化后 edge cache key 不变，会继续返回旧 HTML 10 分钟。
- 重新生成后 126/126 快照成功，0 个缺标题。

部署与线上验证：

- 先部署 126 条快照，修复 7 个空标题页面（shipping/faq/feedback/custom/privacy/signup/partner）；再用新 cache key 部署一次，避免 edge cache 命中旧 shipping 快照。
- 对 sitemap 的全部 126 个 URL 逐条探测：126/126 有 `data-pepmake-snapshot`，126/126 有非空 `<title>`。
- `/shipping` 现在返回 14 个 snapshot 标记、标题 `Shipping & Logistics Policy | PEPMAKE`、1 个 `<h1>`。
