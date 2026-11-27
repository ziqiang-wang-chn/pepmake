# pepmake.com 线上审计问题修复记录（2026-11-27）

对应报告：`reports/site-audit/pepmake-site-audit-2026-11-27.md`
范围：本地仓库 `F:\deomo`（master），未部署、未 push。

## 一、已修复

| 报告 ID | 问题 | 修复方式 | 改动文件 |
|---|---|---|---|
| P0-1 | `/feedback` 全语言白屏 | `Feedback.jsx` 使用了 `localePath` 但从未导入；补 `import { localePath } from '../config/locales'`，并按 locale 生成 canonical 与相关链接 | `src/pages/Feedback.jsx` |
| P1-1 | `/privacy` `/terms` `/shipping` title 为空 | 根因是 react-helmet 的 `<title>` 收到多个子节点（文本 + 表达式）时输出空标题；统一改成单个模板字符串 | `src/pages/Privacy.jsx`、`Terms.jsx`、`Shipping.jsx` |
| P1-2 | 商品详情 title 为空 | 同上改成模板字符串；本地化详情补英文说明条 | `src/pages/Products.jsx` |
| P1-3 | 本地化首页 title 仍是英文 | 新增 `seo.homeTitle` 五语键，首页改为 `t('seo.homeTitle')` | `src/i18n/*.js`、`src/pages/Home.jsx` |
| P1-4 | FAQ title 仍是英文 | 新增 `seo.faqTitle`、`seo.faqDesc` 五语键 | 同上 + `src/pages/Faq.jsx` |
| P1-5 | 首页评价（`src/data/feedback.js`）只有 en/es | 新增 `src/data/feedback-l10n.js`，为 9 条评价补齐 pt/fr/de 的标题、客户原话、正文、alt 与图注；`feedback.js` 在模块加载时合并，首页卡片与 `/feedback` 同时生效。合并时逐语言累加（首版按原始 entry 展开导致后一语言覆盖前一语言，已修正） | `src/data/feedback-l10n.js`、`src/data/feedback.js` |
| P1-9 | 巴西批次案例的图注只是"Laboratory results (1 of 5)"一类占位文案，正文也没说明表格该怎么读 | 逐张识图后重写：7 张图注改为带 SKU、批号、纯度与净肽质量的具体说明；正文扩为四段（送检事实、表格读法含纯度和净重与灌装余量的区别、批号可追溯清单、客户"先自测再下单/100 kg 在途"的决策逻辑），并给出整套结果 99.17–99.96% 的区间而非只挑最好的一支；五语同步 | `src/data/feedback.js`、`src/data/feedback-l10n.js` |
| P1-10 | 评价画廊里手机长截图被按原比例铺开，单张占近 1800 px 高，旁边还留大片空白 | 画廊图片限高 620 px、宽度按内容自适应、按钮宽度改为 `fit-content`，`figure` 加 `min-width: 0` 防网格撑破 | `src/styles/pages/feedback.css` |
| P1-6/P1-7 | About、FAQ 整段英文 | About 页所有硬编码英文迁入 `about.*` 五语键；FAQ 合作伙伴区与页脚 CTA 迁入 `faq.*` 五语键；博客免责迁入 `press.disclaimer` 五语键 | `src/pages/About.jsx`、`Faq.jsx`、`src/components/PressMarquee.jsx`、`src/i18n/*.js` |
| P1-8 | `/checkout` 整页英文 | 标题、H1、空态标题/说明/按钮接入 `checkout.*` 键；空态按钮链接改 locale 路径 | `src/pages/Checkout.jsx`、`src/i18n/*.js` |
| P1-9 | 商品详情约 90% 英文无提示 | 非英文详情页标题下新增"技术资料当前为英文"提示条（`products.englishDossier` 五语键） | `src/pages/Products.jsx`、`src/styles/pages/products.css` |
| P1-10 | 移动端购物车 FAB 被 Cookie 条遮挡 | Cookie 条存在时 FAB 上移 170px（`body:has(.cookie-bar)`），脱离遮挡区 | `src/index.css` |
| P1-11 | `/de` 首页 `tirzepatide.webp?v=3` 404 | 该文件在 R2 上不存在；商品 API 的 Tirzepatide 实际图为 `TR.webp?v=3`（已验证 200），首页改为正确文件名 | `src/pages/Home.jsx` |
| P1-12 | 联系表单中英混排 | 姓名标签/占位符、联系偏好标签、Email Only 选项、用户名标签、电话/Telegram/邮箱占位符全部接入 `contact.*` 键，并按市场给出本地号码格式 | `src/pages/Contact.jsx`、`src/i18n/*.js` |
| P2-1 | `og:locale` 缺失 | App 级 Helmet 增加 `og:locale`（en_US/es_ES/pt_BR/fr_FR/de_DE） | `src/App.jsx` |
| P2-2 | `/products/rt` 重复内容 | `_redirects` 增加 5 条 301（含四语言前缀）到 `/products/retatrutide` | `public/_redirects` |
| P2-3 | 分类页/列表页 description 超长 | 分类页与产品列表页在 155 字符处按词边界截断；首页改用本地化的 `home.heroSubtitle` | `src/pages/CategoryPage.jsx`、`Products.jsx`、`Home.jsx` |
| P2-5 | 年龄门与页面两个 H1 | 年龄门标题改为 `<h2>`，容器加 `role="dialog" aria-modal aria-labelledby` | `src/components/AgeGate.jsx` |
| P2-6 | 地图 pin 触摸目标 13.2px | 按钮热区改为 clamp(24px, 5vw, 32px)，可见圆点由伪元素绘制、保持原视觉大小 | `src/styles/pages/home.css` |
| P2-8 | `/pt/blog` 零文章 | 非英文语言在本地文章为空时回退英文文章列表，卡片跳英文路径并显示"仅英文"提示 | `src/pages/Blog.jsx`、`src/styles/pages/blog.css`、`src/i18n/*.js` |
| P3-3 | PT `LIBERAÇÃOO` 错字 | 仓库内已是 `LIBERAÇÃO`（线上为旧构建），随本次发版生效 | — |
| P3-5 | 页脚法律链接触摸目标 123×15 | 移动端 `.footer-legal .legal-link` 强制 inline-flex + 44px 最小高度 | `src/index.css` |
| P3-6 | `feature-label` 对比度 4.49 | 颜色由 `var(--text-muted)` 改为 `#52606f` | `src/styles/pages/home.css` |
| P3-7 | 语言切换按钮 aria-label 与可见文本不一致 | aria-label 前置当前语言代码（如 `EN — Change language…`） | `src/i18n/index.jsx` |
| — | `/about` JSON-LD 两个 Organization | 删除 About 页重复的 Organization 节点，统一引用 App 已有 `#organization`；补 `og:title/og:description` | `src/pages/About.jsx` |

## 二、未修复（需文案/法务/商务输入，不宜由工程侧代写）

| 报告 ID | 事项 | 原因 | 已做的工程准备 |
|---|---|---|---|
| P1-8 | Checkout 其余字段/错误提示仍为英文 | 支付与地址字段文案需与 OxaPay 流程、各地地址格式核对 | 61 个 `checkout.*` 键已具备，可直接续接 |
| P1-9 | 商品详情研究文案（约 40 SKU × 4 语言） | 科研表述（纯度、批次、复溶）不宜机器翻译 | 已加英文提示条 + `noindex` 保持 |
| P2-4 | 全站仅 USD、单位英文 | 是否上本地货币属定价/汇率策略 | — |
| P2-9 | 德语站无 Impressum | 需公司主体、责任人与地址等信息 | — |
| P3-2 | 法语未使用不换行空格 | 属排版规范，需逐语校对 | — |
| P3-8 | ES `¿`/`?` 1 处不配对 | 未定位到具体句 | — |
| 待确认 | 同意前是否触发 GTM/DoubleClick | 测试环境已点过 Accept，无法判定 | 代码注释显示按 consent 后加载，需线上核验 |

## 三、验证

1. `npm run build`：通过（250 条预渲染路由）。
2. 本地 `dist/prerender/*.html` 抽查：`privacy/terms/shipping/products/*` 的 `<title>` 非空。
3. 待部署后线上复验清单：
   - 5 语言 `/feedback` 首屏有内容且 console 无 `localePath` 报错；
   - `/pt` `/fr` `/de` `/es` 的 `/feedback` 与首页评价卡片均为本地语言（本地 Dev 实测 `/pt` `/fr` `/de` `/es` 英文段计数 = 0）；
   - 5 语言 `/privacy` `/terms` `/shipping` `/products/retatrutide` title 非空；
   - `/es` `/pt` `/fr` `/de` 首页 title 为本地语言；
   - `/products/rt` 301 到 `/products/retatrutide`；
   - 390 视口 `/de/products` 的 FAB 命中测试返回 FAB 自身；
   - `/de` 首页不再请求 404 的 `tirzepatide.webp`；
   - `/pt/blog` 有文章且显示英文回退提示。

