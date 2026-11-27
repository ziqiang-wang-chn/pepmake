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
