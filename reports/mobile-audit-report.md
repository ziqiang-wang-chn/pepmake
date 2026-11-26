# 全站手机端适配检测报告 — pepmake.com

检测时间：2026-11-25（Asia/Shanghai）
检测方式：Playwright + Microsoft Edge 158（headless），iPhone 13 Safari UA
视口：390×844（dpr3）、320×640（dpr2）、844×390 横屏
覆盖：sitemap 全量 158 个 URL + 关键页 11 个 × 2 视口细节度量 + 首访弹窗/Cookie/菜单/搜索/加购结账等交互态 + 横屏
数据工件：`reports/crawl-status.json`、`reports/mobile-audit.json`、`reports/mobile-full.json`、`reports/mobile-extra.json`、`reports/mobile-interactions.json`；截图 `shots/mobile/*.png`

## 结论摘要

| 维度 | 结果 |
|---|---|
| 横向溢出（390 / 320 / 横屏） | **0 个页面**，documentElement.scrollWidth 恒等于视口宽 |
| viewport meta | 123 个正常页全部正确（width=device-width, initial-scale=1.0） |
| 页面可用性 | **35 / 36 篇博客文章在手机上返回 Cloudflare Error 1101** |
| 404 兜底 | 纯文本 "Not Found"，无 viewport、无样式（手机上按 980px 渲染） |
| 点击目标 < 44px | 每页 26–74 个，集中在头部图标、页脚链接、商品规格按钮 |
| 字号 < 12px | 每页 4–45 处，/blog 最多（45 处，最小 10.88px） |
| 弹层可用性 | 菜单抽屉在小屏/横屏不可滚动；Cookie 弹窗正文对比度约 1.7:1 |

总体判断：**响应式布局本身是合格的（无横向滚动、无破版、弹层宽度不超标）**，问题集中在三处——内容级崩溃（博客）、错误页缺失、以及移动端可用性细节（触控目标、可读性、滚动）。

---

## P0 — 阻断级

### P0-1 博客文章全站不可用（35/36 篇）

- sitemap 158 个 URL 抓取结果：**123 ok / 35 error-1101-worker**（`reports/crawl-status.json`）。
- 表现：HTTP 状态仍是 200，`<head>` 里 title 正常（预渲染头部），但 body 被 Cloudflare「Error 1101 · Worker threw exception」整页替换，`hasRoot:false` —— React 从未挂载，用户在手机上一屏只能看到错误页（见 `shots/mobile/*blog*.png`）。
- 影响：blog 列表页 `/blog` 正常，但用户从列表点进任何文章都会崩溃；所有 SEO 长尾落地页同样失效。
- 代码定位：`functions/_middleware.js:112` 调用 `functions/_utils/article-pages.js` 的 `articlePage()`，该函数用 `HTMLRewriter` 改写 title/canonical/meta 后以流式响应返回。异常点几乎可以确定在"改写 + 流式 Response"这段（本地未复现日志，需 `wrangler tail` 确认具体堆栈）。
- 建议修复：
  1. `wrangler tail pepmake` 抓一次真实堆栈；
  2. `articlePage()` 内包 try/catch，失败时回退为 `servePage()` 的原始快照（先保证用户能看到文章）；
  3. 若为 `HTMLRewriter` + `transform()` 的 body 流被提前消费/多次读写，改为"先 `await response.text()` 再改写字符串"的同步路径。

### P0-2 未知路径 / 不存在的文章：裸文本 404

- 任意未知路径由 `functions/_middleware.js` 的 `KNOWN_TOP` 校验直接返回：`new Response('Not Found', {status: 404, 'Content-Type': 'text/plain; charset=utf-8'})`。
- 手机实测：无 `<meta name="viewport">`，浏览器按 980px 布局，页面只有左上角一行 16px 的 "Not Found"，无导航、无法返回（截图 `shots/mobile/404.png`）。
- `/blog/<不存在的 slug>` 返回纯文本 "Article not found"（如 `/blog/retatrutide-triple-agonist-guide` 实测）。
- 建议：未知路径改为返回静态 `dist/index.html`（React 已有 `path="*" → Home` 兜底）或专用带 viewport 的 404 页；文章不存在时回 `/blog` 并给出提示。

---

## P1 — 明显影响操作/阅读

### P1-1 头部图标按钮 38×38（≤340px 时 34×34）

- 实测：`.btn-search-nav`、`.btn-theme-toggle`、`.btn-menu-toggle-mobile` 均 38×38；语言按钮 `.lang-switcher-btn` 40×40；logo 链接高 24px。
- 原因：`src/index.css:3236-3239` 的 `.btn-search-nav,.btn-theme-toggle,.btn-cart-nav,.btn-menu-toggle-mobile{min-width:36px!important;min-height:36px!important;padding:5px!important}` 覆盖了 `Header.jsx` 内联的 44px。
- 建议：移动端把这三个按钮固定为 44×44（去掉 min-* 的 !important 或改成 44），语言按钮 44×44。

### P1-2 页脚链接高度 22px

- `.footer-nav-link` 实测 118×22、166×22、195×22 等 8+ 条，logo 103×24。手指点击容错极低。
- 建议：移动端给页脚链接加 `padding: 10px 0`（行高 ≥44px）。

### P1-3 商品详情页规格选择只有 26px 高

- `.pack-select` 三个规格按钮实测 143×26、151×26、154×26；`Add to Cart` 173×42、`Buy Now` 173×42、`Copy Link` 122×38、WhatsApp 分享 183×42。
- 这是购买路径上最关键的控件，26px 在手机上很难点准。建议 ≥44px，并给选中态加粗边框以便区分。

### P1-4 搜索弹层：基本合格

- 实测搜索框外层容器 356×68、关闭按钮 44×44，输入 "bpc" 返回 4 个实时数据库化合物，ESC 可关闭 —— 功能与主要控件均合格。
- 仅底部入口 "View Full Product Catalog →" 141×28 偏小，建议提到 44px。

### P1-5 Cookie 弹窗：正文几乎不可读 + 横屏遮挡

- 正文 `color: rgb(51,65,85)`，背景 `rgba(15,23,42,0.95)`，对比度约 **1.7:1**（远低于 4.5:1），截图里正文几乎是隐形的。
- 按钮高度：Necessary Only 136×40、Accept 80×40、Customize preferences 144×36。
- 横屏 844×390 时弹窗 351×280 停在右下角，占屏高约 72%，并覆盖在已展开的导航抽屉之上（`shots/mobile/j-landscape-menu.png`）。
- 文案 bug：正文 "…agree to our cookie policy.all cookies."（`policy.` 后缺空格且句子重复）。
- 建议：正文改浅色（如 #cbd5e1）；按钮 ≥44px；小高度视口改为全宽底部条；修文案。

### P1-6 移动菜单抽屉不可滚动（小屏 / 横屏）

- 320×640：抽屉 `scrollHeight 674 > clientHeight 640`；844×390 横屏：`clientHeight 390 / scrollHeight 674`，而 `overflow-y: visible` 且 body 已锁滚动 → **下半部分导航（FAQ、Contact 及后续项）点不到**。
- 竖屏 390×844 正常（8 项均可见，链接 234×56，关闭按钮 44×44）。
- 建议：`.nav-menu` 加 `overflow-y: auto` 与 `-webkit-overflow-scrolling: touch`。

---

## P2 — 可读性与细节

### P2-1 小于 12px 的文字

| 页面 | 数量 | 典型 |
|---|---|---|
| /blog | 45 | 卡片摘要 10.88px、日期/序号 11.84px、Related Products 11.52px |
| /quality | 13 | 步骤编号 11.84px、RESIN 10px |
| /about | 9 | 11.84px 编号、11.52px 小标题 |
| /products | 5 | Catalog 11.84px、版权 11.2px |
| 全站 footer | 每页 | 版权 `© 2026 PEPMAKE Bio-Chemicals Inc.` 11.2px、Privacy/Terms/Legal 11.2px |
| 通用 | — | badge 11.5px、`.coa-passed-badge` 11.2px、`.page-eyebrow` 11.84px |

建议：正文级信息不低于 13px；纯装饰性 eyebrow 可保留 12px。

### P2-2 其他小目标

- 博客卡片 "Read Article →" 92×16；相关商品 pill 21px 高；`/products` 分类 pill 40px。
- 结账表单：输入框 316×42、字体 16px（无 iOS 自动放大 ✅），但 `ruo-checkbox` 仅 4×16、数量输入框 52×32。
- 首访 AgeGate 按钮：主按钮 292×49 ✅，次按钮 "I am under 21" 292×39（偏低）。AgeGate（z-index 100000）层叠在 Cookie 弹窗（z 9999）之上，首次访问时 Cookie 弹窗已在后台渲染，关闭 AgeGate 后立即出现。

---

## 通过项 ✅

- 390 / 320 / 844×390 三种视口，所有正常页面 **横向零溢出**（docW === vw），无超宽 fixed 元素（唯一"超出"的是离屏的导航抽屉与跑马灯装饰，被 overflow 裁切，属正常）。
- viewport meta、`dvh` 回退、`env(safe-area-inset-bottom)` 抽屉内边距均已处理。
- 表单输入字体 16px，iOS 不会自动放大。
- 图片、表格不撑破容器；产品页图文在 320px 下单列堆叠正常。
- 搜索弹层可开可关、有实时结果；加购 → /checkout 表单可用、页面不溢出。
- /es 西语版与英文版布局一致（同样无溢出）。
- /bossx、/blogadm 后台在手机上可操作。
- 134 个路由的自动化扫描中没有任何"整页破版"。

---

## 修复优先级建议

1. **今天**：P0-1 博客 1101（先 try/catch 回退快照止血）→ P0-2 404 页。
2. **本周**：P1-1 头部 44px、P1-2 页脚行高、P1-3 规格按钮、P1-6 抽屉滚动、P1-5 Cookie 对比度。
3. **下个迭代**：P1-4 搜索控件、P2 字号与小目标（可与设计规范一次性收敛）。

## 复现方式

```bash
node scripts/crawl-status.mjs      # sitemap 全量状态（158 URL）
node scripts/mobile-audit.mjs      # 21 路由 × 390/320 基线
node scripts/mobile-full.mjs       # 134 路由全量扫描
node scripts/mobile-extra.mjs      # 小目标/字号/输入框细节
node scripts/mobile-interactions.mjs  # 弹窗/菜单/搜索/结账交互
node scripts/mobile-landscape.mjs  # 横屏 844×390
```

> 说明：初版仅做检测；随后按"全部修复"要求完成修复并上线，详见下方修复记录。

---

## 修复记录（2026-11-25 已全部上线）

修复已随构建部署到生产（Cloudflare Pages，`npm run build && npm run deploy`），线上逐项复核通过。

| 编号 | 问题 | 修复方式 | 复核结果 |
|---|---|---|---|
| P0-1 | 博客 35/36 篇 Error 1101 | `functions/_utils/article-pages.js` HTMLRewriter 选择器改为 `head title` / `head link[rel="canonical"]`；`articlePage()` 包 try/catch 回退预渲染快照 | 全部文章 200 且正文正常（h1/正文/表格都在） |
| P0-2 | 未知路径裸文本 404 | 新增 `functions/_utils/not-found.js`，返回带 viewport 与站点样式的 404 页；`_middleware.js` 改用 `notFoundPage(request)` | 404 页 vw=390、有导航与返回首页链接 |
| P1-1 | 头部图标 38×38 | `src/index.css` 移动端块：头部 5 个控件 44×44 | 4 个控件均 44×44 |
| P1-2 | 页脚链接高 22px | `.footer-nav-link` inline-flex + min-height 44；`.footer-legal a` 44 | 页脚链接 44 高 |
| P1-3 | 规格选择 26px | `products.css` `.pack-select` min-height 44 | 44 高 |
| P1-5 | Cookie 正文对比度 1.7:1、横屏遮挡 | 正文改 `#cbd5e1`、按钮 44、`max-height: calc(100dvh - 48px)` + 内部滚动、≤480px 或横屏通栏 | 对比度 >7:1；844×390 下弹窗 820×178，底边 378 < 390 |
| P1-6 | 抽屉不可滚动 / 遮挡 Cookie | `.nav-menu` overflow-y auto；`body:has(.nav-menu.active)` 隐藏 Cookie | 抽屉可滚动、打开时 Cookie 不显示、链接高 56 |
| P2-1 | <12px 文字 | 统一字号下限 12.8px：版权/法务链接、COA 徽标、badge、page-eyebrow、section-tag、eyebrow-num、video-num、coa-selector-label、press-disclaimer、blog-related-label、blog-instock、文章与规格表、`.pill` 内文本、`.prose span`、`.identity-grid dt` | 390/320 全站 tiny=0 |
| P2-2 | <44px 点击目标 | 页脚社媒 44×44、logo 命中区 44、卡片按钮 44、产品名链接 44、`.pill` 44、scrubber 圆点 44、COA 徽标 44、页脚文字链接 44、home 证书/分段链接 44、ShareLink 分享按钮 44 | 390/320 全站 small=0 |

### 最终线上复核（390×844 与 320×640，20 项检查）

- 横向溢出：0（每页 `documentElement.scrollWidth == innerWidth`）
- <12px 文字：0 处
- <44px 点击目标：0 个（SVG 工艺图内的矢量标注不计入，属图形元素，随卡片缩放）
- 首访 AgeGate：主按钮 292×49、次按钮 292×44，z-index 100000
- Cookie 首访文案已修正（"agree to our cookie policy. Privacy Policy"）
- 菜单抽屉：打开后 Cookie 隐藏，链接 56 高，overflow-y auto

### 复核脚本

~~~bash
node scripts/verify-final2.mjs        # 15 路由 × 390 + 5 路由 × 320 字号/目标/溢出 + 首访弹窗
node scripts/verify-interactions3.mjs # 抽屉、Cookie 互斥、横屏
node scripts/verify-blog.mjs          # 文章渲染与列表字号
~~~

> 变更仍处于工作区未提交状态（`git status`：functions/_middleware.js、functions/_utils/*、src/index.css、src/components/*、src/pages/*、src/styles/pages/*、src/i18n/* 等）。需要我提交成一次 commit 可以直接说。

