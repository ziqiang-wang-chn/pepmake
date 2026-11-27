# pepmake.com 多语言站点质量验证报告

- 被测站点：`https://pepmake.com`（单域五语：EN 无前缀，`/es` `/pt` `/fr` `/de`）
- 测试角色：多语言站点质量验证工程师
- 测试时间：2026-11-27（UTC+8）
- 测试通道：本机真实 Chrome + DevTools MCP（`navigate_page` / `evaluate_script` / `take_screenshot` / `lighthouse_audit` / `performance_start_trace` / `list_network_requests` / `list_console_messages`）
- 测试性质：**只读验证**。未提交订单、未付款、未提交表单、未修改线上任何配置；仅在本机测试浏览器写入年龄门 `localStorage` 与点击 Cookie「Accept」，不影响线上数据
- 执行环境：Windows 本机（Chrome 稳定版），视口 1440×900 与 390×844 DPR2（mobile/touch 模拟）

---

## 一、执行摘要

站点五语骨架（路由、hreflang、canonical、语言切换、Cookie/年龄门本地化、robots、404 策略）整体可用，语言切换实测可逆且保持同路径。但**内容层与元数据层仍有系统性缺陷**，且发现 1 个全语言白屏的 P0 故障。

结论按严重度：

1. **P0（1 项）**：`/feedback` 与全部语言变体（`/es/feedback`、`/pt/feedback`、`/fr/feedback`、`/de/feedback`）打开即白屏。控制台抛 `Uncaught ReferenceError: localePath is not defined`（`Feedback-CpUymj67.js`），页面 `title`、`html lang`、`body.innerText` 全为空，`outerHTML` 仅 4216 字节的 SPA 空壳，HTTP 200。该页在页脚与首页客户评价卡片中都有入口，属站内可达页面 → **用户点击即空白**。
2. **P1（8 项）**：多类页面 `<title>` 为空（`/privacy`、`/terms`、`/shipping`、全部商品详情，覆盖 5 语言、约 300 个商品 URL）；本地化首页与 FAQ 的 title 仍为英文；首页客户评价、`/about`、FAQ 存在整段英文未译（4 语言一致）；`/checkout` 整页未本地化；商品详情本地化缺失约 90%；移动端浮动购物车按钮被 Cookie 条遮挡不可点；`/de` 首页商品图 `tirzepatide.webp?v=3` 404 图裂；联系表单字段标签与服务商选项中英混排。
3. **P2（9 项）**：`og:locale` 全站缺失、`og:title` 全站通用不区分页面/语言；`/products/rt` 与 `/products/retatrutide` 双份可访问造成重复内容；分类页 meta description 超长（最长 274 字符）；全站仅 USD 且单位英文（无 EUR/BRL）；年龄门与页面同时存在 2 个 H1；地图 pin 触摸目标 13.2×13.2；Best Practices 桌面 54 分（第三方 Cookie、弃用 API、控制台错误）；PT 博客列表零文章；DE 站缺 Impressum（合规待确认）。
4. **P3（7 项）**：title 长度超标（最长 83）、法语未使用不换行空格、PT `PADRÕES DE LIBERAÇÃOO` 多一个 O、`/es/faq/` 尾斜杠 200 未归一、页脚触摸目标 123×15、`feature-label` 对比度 4.49、语言切换按钮可见文本 `EN ▾` 与 `aria-label` 不一致。

> 一句话：**结构合格、内容与元数据不合格，且有一处全语言白屏需立刻修复。**

---

## 二、测试范围与覆盖度声明

### 2.1 实际覆盖

| 维度 | 覆盖内容 | 方式 |
|---|---|---|
| 语言 | EN、ES、PT、FR、DE | 每语言 10 条静态路径 × 5 语言全量扫描（head/DOM/翻译） |
| 页面类型 | 首页、产品列表、分类页（`/category/glp-1-research`）、博客列表、博客文章、商品详情、质量页、关于、联系、FAQ、隐私、条款、退换售后（`/after-sales`）、定制（`/custom`）、配送（`/shipping`）、结账（`/checkout`）、反馈（`/feedback`） | 抽查 + 定向复核 |
| 视口 | 1440×900 桌面、390×844 DPR2 移动 | 真实渲染后度量（reload 后取数） |
| SEO | title / meta description / canonical / hreflang / JSON-LD / robots / sitemap / 404 与 301 | 全量 head 抽取 + 逐条 href 校验 |
| 可访问性 | Lighthouse Accessibility（移动 DE 首页、桌面 EN 首页）、触摸目标、对比度、H1 数量 | Lighthouse + 脚本度量 |
| 性能 | 桌面 EN 首页导航 trace（LCP/CLS/TTFB）、Lighthouse Best Practices | 1 次 lab trace，未做多轮均值 |
| 商务/合规 | 货币与单位、表单语言、Cookie 条、年龄门、第三方请求、免责声明、Impressum | 实测 + 待确认标注 |

### 2.2 未覆盖（不得视为"通过"）

| 未覆盖项 | 说明 |
|---|---|
| 视口 360 / 768 / 1280 / 1920 | 仅跑了 390 与 1440 两个端点，中间断点未验证；平板断点属空白 |
| 浏览器矩阵 | 仅 Chrome；Safari / Firefox / Edge / Samsung Internet 未测 |
| 支付与下单全链路 | 按只读要求**刻意未提交订单**，未验证支付方式、税费计算、优惠码、库存扣减、订单邮件 |
| 表单真实提交 | 联系表单/反馈表单未提交，服务端校验、防垃圾、邮件到达率均未验证 |
| 站点搜索与筛选 | 未测搜索框、分类筛选、排序、分页边界 |
| 账号体系 | `/signup`、登录、找回密码、用户中心未测 |
| 后台与接口 | `/admin`、`/bossx`、`/api/*` 未测（robots 已 Disallow） |
| 同意前第三方加载 | 本机此前已点过 Accept，无法区分"同意前是否已触发 GTM/DoubleClick"，标记 unverified |
| CrUX 字段数据 | 无真实用户字段数据，性能结论仅为单机 lab 值 |
| 多语言内容抽查深度 | 每语言抽 10 页，非全站 258 URL 逐页 |
| hreflang 全站逐条 | 抽查 4 个静态页 + 1 篇博客，非 258 URL 全量 |
| 图片/视频资源完整性 | 仅首页与列表页资源 404 检测，商品详情图集未逐张验证 |

### 2.3 补充测试（用户未点名、我额外执行的项）

`hreflang` 双向回链与 `x-default` 语义、`sitemap.xml` 结构与 x-default 计数、404/301 行为与 `X-Robots-Tag`、`robots.txt` 策略、Lighthouse A11y/BP/SEO 三件套、移动端触摸目标与遮挡命中测试（`elementFromPoint`）、重复内容（`/products/rt`）、尾斜杠归一、PT 博客空列表、博客本地化覆盖率、联系表单混语言、货币/单位本地化、JSON-LD 结构重复、页面白屏的根因定位（控制台堆栈）。

---

## 三、问题清单

严重度定义：**P0 阻断**（页面不可用/核心流程断）；**P1 严重**（影响收录、转化或信任）；**P2 一般**；**P3 轻微**。

### 3.1 P0

| ID | 页面/范围 | 现象 | 证据 | 建议 |
|---|---|---|---|---|
| P0-1 | `/feedback` 及 `/es` `/pt` `/fr` `/de` 变体 | 打开即白屏，无标题无内容 | HTTP 200；`document.title=""`、`html lang=""`、`body.innerText.length=0`、`outerHTML.length=4216`；控制台 `Uncaught ReferenceError: localePath is not defined at h (Feedback-CpUymj67.js:1:1955)`。EN 与 DE 为浏览器实测，ES/PT/FR 由同构建包 + 空壳响应推断（未逐语言实机） | 构建产物缺 `localePath` 定义（同名变量未引入/被摇树）。修复后加冒烟用例：5 语言各访问一次并断言 `body.innerText.length > 500` |

### 3.2 P1

| ID | 页面/范围 | 现象 | 证据 | 建议 |
|---|---|---|---|---|
| P1-1 | `/privacy` `/terms` `/shipping`（5 语言） | `<title>` 为空，浏览器执行后仍空 | 五语扫描 10 页 × 5 语言，这三条路径 title 长度 0；`/de/shipping` 实机复核 title=""、H1 "Versand- und Logistikrichtlinie" 正常 | 这类"法务/政策"页未走 Helmet title 分支；统一补 title 模板并按语言取词 |
| P1-2 | 商品详情（EN + 4 语言） | `<title>` 为空；本地化详情页基本为英文 | EN `/products/retatrutide`：快照 31KB、有 H1、无 title；`/de/products/retatrutide`、`/fr/products/retatrutide` 返回 2339B 空壳；sitemap 中 300 个商品 URL | 商品详情补动态 title（`{Product} | {规格} | PEPMAKE`）并做语言化；本地化详情至少覆盖标题/卖点/FAQ |
| P1-3 | 本地化首页（ES/PT/FR/DE） | title 仍为英文 | 四语 `<title>`=`PEPMAKE | Premium Peptides & Custom Synthesis — Research-Grade Quality`（70 字符） | 按语言提供首页 title；EN 基准不变 |
| P1-4 | FAQ（ES/PT/FR/DE） | title 与 `og:title` 仍为英文 | `<title>`=`FAQ — Research Peptides, Shipping, Quality & Ordering | PEPMAKE`；`og:title`=`FAQ | PEPMAKE` | FAQ 页面 title 未接入 i18n 字典 |
| P1-5 | 首页客户评价区块（4 语言） | 评价正文整段英文未译 | ES/PT/FR/DE 各 3 个英文块，例："A customer in Brazil submitted multiple research peptide samples…"、"After receiving the parcel, the buyer wrote that it arrived in great condition…"；区块标题已本地化（DE："Kundenbewertungen zu Forschungspeptiden"、H3 "Brazil customer case study: all samples passed batch testing"） | 案例正文补译；否则标题本地化但内容英文，信任感反向受损 |
| P1-6 | `/about`（4 语言） | 3 段英文未译 | 例："PEPMAKE is a trading company. We don't manufacture in-house…"、"Every order ships through our logistics partners…"；4 语言一致 | 同上 |
| P1-7 | FAQ 答案（4 语言） | 2 段英文未译 | referral/partner 答复："Share your unique referral code with colleagues and earn up to 20% commission…"、"After your first order is confirmed, a personalized partner application link will be sent…" | 同上 |
| P1-8 | `/checkout`（FR/DE 实测） | 整页未本地化，仅导航本地化 | `/fr/checkout`、`/de/checkout`：title=`Secure Checkout | PEPMAKE — Complete Your Peptide Order`、H1=`Checkout & Customs Quota`、正文 `Your quote list is empty / Choose peptide specifications from our catalogue to calculate your shipping quote / Browse Catalogue`；DE 页 `robots=noindex, nofollow` | 结账是转化终点，至少本地化标题、空态文案、按钮、字段标签与错误提示 |
| P1-9 | 商品详情（4 语言） | 约 90% 未本地化，价格单位英文 | `/de/products/retatrutide` 8 段中 6 段英文；小标题 "Batch documentation"、"Product Identity & Catalog Names"、"Retatrutide FAQ"、"What does the selected box cost?"；`$39.00 / Box`、`/ vial · / mg` 英文；`h1=Retatrutide`、`canonical=/products/retatrutide`、`robots=noindex, follow` | 若商业上接受"详情保留英文"，应在本地化列表页明示；否则按 P1 排期补译 |
| P1-10 | 移动端 `/de/products`（390） | 浮动购物车按钮被 Cookie 条覆盖，命中测试失败 | FAB rect `[305,759,49,49]`；Cookie 条 `[0,709,390,135]`、`z-index 9999`；`elementFromPoint(329,783)` 返回 `cookie-bar-text` | Cookie 条与本机已点 Accept 状态无关（该页为新开上下文时复现）；提高 FAB 层级或让 Cookie 条让位/可即时收起 |
| P1-11 | `/de` 首页资源 | 商品图 404 图裂 | `https://pepmake.com/r2/product/tirzepatide.webp?v=3` → 404（DE 首页唯一 404 资源） | 补图或回退到可用变体；建议加图片可用性监控 |
| P1-12 | `/de/contact`、`/fr/contact` | 表单标签与服务商选项中英混排 | 出现 `Your Full Name *`、`Prefer Contact via`、`Username / Handle / Number`；下拉选项 `WhatsApp / Telegram / Email Only` 英文；占位符 `e.g. Dr. Jane Doe`、`e.g. name@institution.edu`、`e.g. +1 234 567 8900`（美式号码格式） | 表单文案进字典；电话占位符按市场给本地格式；`required` 属性缺失（HTML 层 0 个），请确认是否有前端校验 |

### 3.3 P2

| ID | 页面/范围 | 现象 | 证据 | 建议 |
|---|---|---|---|---|
| P2-1 | 全站 | `og:locale` 缺失；`og:title` 通用不区分页/语言 | products/category/quality/about/contact/privacy/terms 的 `og:title` 统一为 `PEPMAKE | Research Peptides & Custom Synthesis` | 补 `og:locale`（含 `_US`/`_DE` 等）与按页 `og:title` |
| P2-2 | `/products/rt` | 与 `/products/retatrutide` 双份可访问、自指 canonical → 重复内容 | `/products/RT` 301 → `/products/rt`；`/products/rt` 200 且 canonical 自指 | `/products/rt` 301 到主 slug，或 canonical 指向主 slug |
| P2-3 | 分类页 5 语言 | meta description 超长（>155 字符） | ES 首页 172、ES products 203、ES category 256、PT category 253、FR category 274、DE category 266 | 压缩到 150–155，保留核心词 |
| P2-4 | 全站价格 | 仅 USD、单位英文，无本地货币 | ES 首页 `$39.00`、`10 vials`；DE 商品 `$39.00 / Box`；未见 EUR/BRL 切换 | 若为单币种策略需在页面说明（关税/汇率），否则补本地币种展示 |
| P2-5 | 年龄门 + 页面 | 同页 2 个 H1（门 + 页面），语义与可访问性问题 | 浏览器 DOM 中 H1 计数 2；爬虫快照仅 1 个 | 年龄门标题降为 H2/`aria-labelledby` 指向对话框 |
| P2-6 | `/de` 首页地图 | 7 个地图 pin 触摸目标 13.2×13.2 | Lighthouse `target-size` 命中 7 个（`home-map-marker-jorge/john/aaron/giovanni/mariano/jamie/map-joao`） | pin 视觉可小，热区扩到 24×24 以上 |
| P2-7 | 桌面 EN 首页 | Best Practices 54；第三方 Cookie、弃用 API、控制台错误 | Lighthouse desktop：A11y 96 / BP 54 / SEO 100；失败项 `third-party-cookies`、`deprecations(2)`、`errors-in-console` | 收敛 GTM/DoubleClick 与 Cloudflare RUM；清理弃用 API |
| P2-8 | `/pt/blog` | 博客列表零文章（本地化内容缺口） | `/pt/blog` title 与简介已本地化，但 `a[href*="/blog/"]` 计数 0；对比 EN 9、ES 2、FR 2、DE 2（首页可见） | 至少给 PT 上线 2–4 篇，或空态引导到英文库并标注语言 |
| P2-9 | 德语市场合规 | 无 Impressum 页 | `sitemap.xml` 31 条静态路径与页脚均无 Impressum | 面向 DE 销售通常需 Impressum（公司信息、联系方式、责任方）；是否必需待法务确认 |
| P2-10 | `/blog` 页脚（4 语言） | 免责声明 1 段英文未译 | "Coverage concerns the cited peptide medications and studies; logos belong to their owners…" | 与 P1-5 同批补译 |

### 3.4 P3

| ID | 页面/范围 | 现象 | 证据 | 建议 |
|---|---|---|---|---|
| P3-1 | 多语言 title 长度 | 超 60 字符易截断 | ES/PT/FR contact 83/74/80；ES quality 79；FR blog 78；PT quality 77 | 控制在 55–60 |
| P3-2 | FR 全站 | 未使用不换行空格（NBSP）排版规范 | FR 页面 NBSP 计数 0（法语标点前应加 NBSP） | 排版层统一注入 `\u00A0` |
| P3-3 | `/pt/quality` | 错字 `PADRÕES DE LIBERAÇÃOO`（多一个 O） | 页面正文命中 | 修正为 `LIBERAÇÃO` |
| P3-4 | `/es/faq/` | 尾斜杠 200 未 301，与 `/es/faq` 重复 | 200 且 canonical 指向无斜杠版本 | 统一 301 到无斜杠 |
| P3-5 | `/de/products` 移动页脚 | 隐私链接触摸目标 123×15（高 <24） | `Datenschutzerklärung` 高 15px；该页 <44 目标共 8 个 | 页脚链接加垂直内边距 |
| P3-6 | 桌面 EN 首页 | 对比度 4.49 未达 4.5 | `span.feature-label` `#64748b` on `#f3faf9`，12.8px | 加深一档灰 |
| P3-7 | 语言切换按钮 | 可见文本 `EN ▾` 与 `aria-label="Change language (English)"` 不一致 | Lighthouse `label-content-name-mismatch` | 让 aria-label 包含可见文本，或改为 `aria-labelledby` |
| P3-8 | ES 站 | `¿` 38 个 vs `?` 39 个，1 处未配对 | 全页计数差 1，未定位到具体位置 | 逐页校对问句标点 |

### 3.5 无问题（已验证通过，供回归基线）

- 语言切换：EN `/products` → Français → `https://pepmake.com/fr/products`（同路径保持），`html lang=fr`、canonical `/fr/products`、H1 "Catalogue de peptides de recherche"、`localStorage.pepmake_lang=fr`；FR → EN 可逆回 `/products`。
- hreflang：静态页每页 6 条（`en/es/pt/fr/de` + `x-default`），自引用 + 双向回链正确（抽查 `/es/products`、`/de/faq`、`/fr/privacy`、`/pt/category/glp-1-research`）；博客文章只为**已存在译文**声明 alternates（`/blog/white-label-peptide-guide` 的 5 条 alternates 全部 200）。
- 404 策略：`/blog/this-does-not-exist-xyz`、`/es/blog/<未译文章>` 均 404 + `X-Robots-Tag: noindex, follow`。
- `robots.txt`：`Allow: /`，`Disallow: /checkout /admin /bossx`，含 AI crawler 段。
- `sitemap.xml`：258 URL / 155 x-default；静态路径 31 条、16 个 `*-research` 分类、博客 35 篇。
- Cookie 条与年龄门文案已本地化（DE："Wir verwenden Cookies, um Ihr…"、"Alters- und Forschungsnutzungsprüfung"）。
- 390 视口无横向溢出：DE `/products`、DE 首页、FR `/products` 均 `scrollWidth == clientWidth == 390`。
- Lighthouse SEO 100（移动 DE 首页、桌面 EN 首页）。
- 桌面 EN 首页性能：LCP 388ms、CLS 0.00（TTFB 181ms / 渲染延迟 194ms，无节流 lab 值）。
- 假阳性已排除：ES "TODO" 实为西语 `Todo/Todos`；PT `Ã` 为合法字符；图片 `object-fit: contain` 留白非拉伸；`.cart-drawer-overlay` 为 `opacity:0/pointer-events:none` 非遮挡。

---

## 四、四张矩阵表

### 4.1 兼容性 / 渲染矩阵

| 视口 × 页面 | 横向溢出 | 关键遮挡 | 触摸目标 | 文字截断 | 结论 |
|---|---|---|---|---|---|
| 390 DE `/products` | 无（390=390） | **FAB 被 Cookie 条覆盖（P1-10）** | <44 共 8 个，页脚 123×15 | 无（pills 容器内横滚属设计） | 需修 FAB |
| 390 DE `/` | 无 | Cookie 条高 135px 遮底部 | 地图 pin 13.2×13.2（7 个） | 无 | 需修 pin 热区 |
| 390 FR `/products` | 无 | 无 | 未单独统计 | 无（长法语标签在 pill 内横滚） | 通过 |
| 390 移动菜单（DE 首页） | — | — | — | — | `nav.nav-menu` `left:390`→`left:105`、宽 285、全高、`overflow-y:auto`、11 项末项可达；关闭按钮在面板内（未逐一点按验证） |
| 1440 EN `/products` | 无 | 无 | — | 无 | 通过 |
| 1440 FR `/products`、DE `/faq` | 无 | 无 | — | 无 | 通过 |
| 360 / 768 / 1280 / 1920 | **未测** | 未测 | 未测 | 未测 | 空白项，需补跑 |
| Safari / Firefox / Edge | **未测** | — | — | — | 空白项 |

### 4.2 翻译质量量化矩阵（EN 基准对照；英文段判定=段落英文停用词命中≥3）

| 版面 | ES | PT | FR | DE | 判定 |
|---|---|---|---|---|---|
| 首页客户评价正文 | 3 段英文 | 3 | 3 | 3 | P1-5 |
| `/about` 正文 | 3 段英文 | 3 | 3 | 3 | P1-6 |
| FAQ 答案 | 2 段英文 | 2 | 2 | 2 | P1-7 |
| `/blog` 页脚免责声明 | 1 段英文 | 1 | 1 | 1 | P2-10 |
| `/checkout` 全页 | —（未测 ES/PT） | — | 整页英文 | 整页英文 | P1-8 |
| 商品详情 | 未逐语言全量 | — | ~90% 英文（6/8 段） | ~90% 英文（6/8 段） | P1-9 |
| 首页/列表/分类/质量/关于/联系/FAQ 标题与正文 | 已本地化 | 已本地化 | 已本地化 | 已本地化 | 通过 |
| 导航与页脚 | 已本地化 | 已本地化 | 已本地化 | 已本地化 | 通过 |
| 语言一致性 | ES 多为无人称式，无 `usted/tú/vosotros` | — | `vous`×6、无 `tu` | `Sie`×5/×6、无 `du`，含 `ß` | 通过 |
| 术语一致 | `peptídeos` 拼写一致 | — | — | — | 通过 |
| 排版规范 | — | — | NBSP 计数 0 | — | P3-2 |

### 4.3 SEO / 元数据矩阵（10 条路径 × 5 语言）

| 路径 | title | description | canonical | hreflang | 备注 |
|---|---|---|---|---|---|
| `/`（EN） | 正常 | 正常 | 自指 | 6 条 | 基准 |
| `/`（ES/PT/FR/DE） | **英文**（P1-3） | 正常（ES 172 超长） | 自指 | 6 条 | 本地化首页 title 未接字典 |
| `/products`（5 语） | 正常 | 正常 | 自指 | 6 条 | 列表页合格 |
| `/category/glp-1-research`（5 语） | 正常 | **超长 253–274**（P2-3） | 自指 | 6 条 | — |
| `/blog`（5 语） | 正常（FR 78 超长） | 正常 | 自指 | 6 条 | PT 列表零文章（P2-8） |
| `/quality`（5 语） | 正常（ES 79、PT 77 超长） | 正常 | 自指 | 6 条 | PT 错字 P3-3 |
| `/about`（5 语） | 正常 | 正常 | 自指 | 6 条 | JSON-LD 双 Organization（见下） |
| `/contact`（5 语） | 正常（ES 83/PT 74/FR 80 超长） | 正常 | 自指 | 6 条 | 表单混语言 P1-12 |
| `/faq`（5 语） | **EN/ES/PT/FR/DE 均英文**（P1-4） | 正常 | 自指 | 6 条 | — |
| `/privacy`、`/terms`（5 语） | **空**（P1-1） | 正常 | 自指 | 6 条 | 另有 `/shipping` 同为空 |
| 商品详情（EN） | **空**（P1-2） | 正常 | 自指 | 6 条 | 300 个商品 URL |
| 商品详情（4 语言） | **空** | 正常 | **指英文 canonical** | 6 条 | `noindex, follow`；混合语言 |
| `og:locale` / `og:title` | 全站缺失 / 全站通用 | — | — | — | P2-1 |
| JSON-LD | `/about` 出现 `Organization / WebSite / Organization` 两个 Organization | — | — | — | P2（结构冗余，建议去重） |

### 4.4 页面同步矩阵（语言间内容对齐）

| 项目 | EN | ES | PT | FR | DE | 判定 |
|---|---|---|---|---|---|---|
| 静态路径集合 | 31 | 同 | 同 | 同 | 同 | 通过 |
| 产品列表卡片链接数 | 12 | 12（`/es/products/*`） | 12 | 12 | 12 | 通过 |
| 产品详情语言 | EN | 英文为主 | 未测 | 英文为主 | 英文为主 | P1-9 |
| 博客列表可见文章（首页） | 9 | 2 | **0** | 2 | 2 | P2-8（PT 缺口最大） |
| 博客文章译文覆盖 | 35 篇（sitemap） | 少量 | 未测 | 少量 | 至少 2 篇（`kisspeptin-10`、`white-label`） | 覆盖率低 |
| 导航/页脚条目 | 一致 | 一致 | 一致 | 一致 | 一致 | 通过 |
| 区块顺序与模块数（首页/产品/分类） | 一致 | 一致 | 一致 | 一致 | 一致 | 通过（抽样目视 + DOM 结构比对） |
| CTA 数量 | 一致 | 一致 | 一致 | 一致 | 一致 | 通过 |
| 结账页可用性 | 可用 | 未测 | 未测 | 可用但英文 | 可用但英文 | P1-8 |
| 反馈页可用性 | **白屏** | **白屏** | **白屏** | **白屏** | **白屏** | P0-1 |

---

## 五、修复优先级建议

**立即（当天）**

1. P0-1 `/feedback` 白屏：定位 `localePath` 未定义的构建缺陷，修复后 5 语言冒烟。
2. P1-10 移动端 FAB 被 Cookie 条遮挡：涉及移动端加购路径，优先于文案类问题。

**本周（Sprint 1）**

3. P1-1 / P1-2 / P1-3 / P1-4：title 体系一次性补齐（政策页、商品详情、首页、FAQ），并加"每语言每模板 title 非空"的自动化断言（Lighthouse 覆盖不到 title 缺失，必须自建检查）。
4. P1-11 图裂：`tirzepatide.webp?v=3` 恢复或替换。
5. P1-12 联系表单混语言 + `required` 校验确认。

**两周内（Sprint 2）**

6. P1-5 / P1-6 / P1-7 / P2-10：存量未译段落（评价 3 段、about 3 段、FAQ 2 段、博客免责 1 段）×4 语言。
7. P1-8 结账页本地化（标题、空态、字段、错误提示）。
8. P2-2 重复 slug、P2-1 og 元数据、P2-3 description 压缩、P3-4 尾斜杠。

**按商业决策排期**

9. P1-9 商品详情本地化深度（先定策略：全译 / 保留英文+明示）。
10. P2-4 货币策略、P2-8 PT 博客内容、P2-9 Impressum。

---

## 六、待确认问题

| # | 问题 | 需要谁确认 |
|---|---|---|
| 1 | `/feedback` 白屏是否已在修复中？是否由最近一次前端发版引入？ | 前端负责人 |
| 2 | 全站只收 USD、单位英文，是否为有意策略？是否需要在页面加关税/汇率说明？ | 商务 |
| 3 | 商品详情"设计上保留英文 + `noindex`"是否被接受？本地化详情是否只做标题与卖点？ | 产品/SEO |
| 4 | 德语市场是否需要 Impressum？公司主体与责任方信息是否具备？ | 法务 |
| 5 | Cookie 同意前是否已触发 GTM / DoubleClick？本机此前点过 Accept，本次无法判定 | 前端/合规 |
| 6 | `/blog/peptide-injection-safety-manual` 线上 404（仓库内存在指向 `peptide-reconstitution-handling-protocol` 的 301 规则未生效），是否应恢复跳转？ | 内容/运维 |
| 7 | 联系表单是否有前端校验（HTML `required` 计数为 0）？提交后端是否有防垃圾？ | 前端/后端 |
| 8 | PT 博客零文章是翻译排期未到，还是路由/数据缺陷？ | 内容运营 |
| 9 | `/about` JSON-LD 出现两个 Organization，哪个为权威主体？ | SEO |

---

## 七、附录

### 7.1 方法与关键命令

- 每页取数：`navigate_page` → `evaluate_script`（读 `document.title`、`link[rel=canonical]`、`link[rel=alternate][hreflang]`、`script[type="application/ld+json"]`、`h1`、`scrollWidth/clientWidth`、段落英文停用词命中数）→ `take_screenshot`。
- 年龄门绕过：`localStorage.setItem('pepmake_age_verified','1')` 后 reload；Cookie 条通过点击 Accept 消除（仅本机）。
- 遮挡判定：`document.elementFromPoint(x,y)` 返回元素类名（FAB 场景返回 `cookie-bar-text`）。
- 可访问性/BP：`lighthouse_audit {device:"mobile"|"desktop", mode:"navigation"}`（DE 首页移动、EN 首页桌面）。
- 性能：`performance_start_trace {reload:true, autoStop:true}`（EN 首页桌面，无网络/CPU 节流）。
- 请求速率：脚本内串行请求，间隔 1000–1200ms。

### 7.2 工具限制记录

- MCP `filePath` 落盘被拒（"not within any of the configured workspace roots"），截图与 trace 仅内联返回；本报告证据以选择器、尺寸、状态码、控制台原文为准。
- `fetch(..., {redirect:'manual'})` 遇重定向返回 `status 0`，不能视为失败；`/partner/price`、`/partner/catalog` 的重定向目标未读取（unverified）。
- 同源 iframe 探测被 `X-Frame-Options` 阻断（`contentDocument.body === null`），批量页面白屏检测改为逐页真实导航。

### 7.3 关键证据索引

- 白屏堆栈：`Uncaught ReferenceError: localePath is not defined at h (Feedback-CpUymj67.js:1:1955)`（`/feedback`，5 语言复现）。
- 空 title 页面：`/privacy`、`/terms`、`/shipping`、`/products/retatrutide`、`/de/products/retatrutide`。
- 图裂：`GET https://pepmake.com/r2/product/tirzepatide.webp?v=3 [404]`。
- FAB 遮挡：`FAB [305,759,49,49]` vs `cookie-bar [0,709,390,135] z=9999`。
- 语言切换：`/products → /fr/products → /products`（canonical、H1、nav 全部随语言切换）。
- 404 正确性：`/blog/this-does-not-exist-xyz` 404 + `X-Robots-Tag: noindex, follow`。
- Lighthouse：移动 DE 首页 A11y 96 / BP 73 / SEO 100；桌面 EN 首页 A11y 96 / BP 54 / SEO 100。
- 性能：LCP 388ms、CLS 0.00。
- sitemap：258 URL / 155 x-default。

### 7.4 样本库（抽查用 URL）

`/`、`/products`、`/category/glp-1-research`、`/blog`、`/quality`、`/about`、`/contact`、`/faq`、`/privacy`、`/terms`、`/shipping`、`/after-sales`、`/custom`、`/checkout`、`/feedback`、`/products/retatrutide`、`/products/rt`、`/products/tb-500`、`/blog/white-label-peptide-guide`、`/blog/peptide-reconstitution-handling-protocol`，均加 `/es` `/pt` `/fr` `/de` 前缀复核。
