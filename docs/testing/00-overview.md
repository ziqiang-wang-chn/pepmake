# PEPMAKE 功能全景与测试手册总览

> 站点：https://pepmake.com ｜ 主体：YiTai Global Technology Co., Ltd.（品牌 PEPMAKE）
> 代码库：F:/deomo ｜ 技术栈：React 19 + Vite 8 + React Router 7 + Cloudflare Pages Functions + D1 + R2
> 文档版本：2026-12-02 ｜ 适用代码状态：main（About 已合入、运费卡 2026-12-01 版已上线）

## 0. 本手册的结构

**用例总量 473 条**（P0 194 / P1 199 / P2 80），全部带唯一 ID；`cases.csv` 为结构化清单，`TESTING-MANUAL.md` 为单文件合订本（由 `scripts/build-testing-manual.mjs` 生成，改章节后重跑即可）。

| 文件 | 内容 | 用例编号前缀 |
| --- | --- | --- |
| `00-overview.md`（本文件） | 功能全景、关键业务规则、执行策略、发布门槛 | — |
| `01-smoke-p0.md` | 全站 P0 冒烟用例（每次发布前必跑） | `SMK-xxx` |
| `02-storefront.md` | 前台店面：首页/产品/分类/详情/COA/博客/关于/静态页/含税与语言 | `HOME- CAT- PDP- COA- BLOG- ABT- SITE- UI- SEO-` |
| `03-commerce.md` | 购物车/结账/支付/订单/分销佣金 | `CART- CHK- PAY- ORD- PRT- ADM-` |
| `04-platform.md` | 数据层/内容管道/运费引擎/预渲染与 SEO/运维部署/安全 | `DB- RATE- FX- CNT- PRE- OPS- SEC-` |
| `05-execution.md` | 环境、测试数据、命令、记录规范、发布检查单、回滚预案 | — |
| `TESTING-MANUAL.md` | 以上全部章节合并成的单文件手册 | 全部 |
| `cases.csv` | 全部用例的结构化清单（ID/模块/优先级/类型/预期） | 全部 |

## 1. 系统全景

### 1.1 运行时形态
- **前端**：单页应用，`src/App.jsx` 定义路由；构建产物在 `dist/`（`npm run build`）。
- **后端**：Cloudflare Pages Functions，目录 `functions/api/**`，路由与文件路径一一对应（例如 `functions/api/shipping/rates.js` → `GET /api/shipping/rates`）。
- **数据库**：Cloudflare D1，绑定 `DB`，库 `pepmake-db`（`database_id = 1a4b2fd9-fdcd-4253-9cff-0cd0ef4de02c`），表结构见 `sql/schema.sql`（23 张业务表）。
- **对象存储**：R2 绑定 `BUCKET`（桶 `pepmake-assets`），存 COA 报告与产品图；公共前缀由 `R2_PUBLIC_URL` 决定。
- **支付**：OxaPay（加密货币）+ 人工确认（ManualPending）双通道，见 `functions/_utils/payment-settlement.js`、`payment-reconcile.js`、`oxapay.js`。
- **预渲染**：`scripts/prerender.cjs` 用真实浏览器抓取线上页面，写入 `dist/prerender/**`，再由 middleware 按 UA / `x-prerender-fresh` 决定返回快照还是 SPA 壳；路由清单在 `functions/_utils/prerender-routes.js`。

### 1.2 数据规模（当前）
- 产品：**100** 个（`content/catalog-products.json`），分 **17** 个分类。
- 文章：**35** 篇（`content/articles/*.json`）。
- 运费卡：**494** 张（`sql/logistics_rate_cards_2026-12-01.sql`），覆盖 **223** 个国家/地区，其中停用（`is_active=0`）**2** 张（MX、IL 的 QC 专线）。
- 预渲染快照：**176** 个 HTML。
- 语言：**英文单语**（`src/config/locales.js` 只剩 `en`；`/es``/pt``/fr``/de` 前缀仅用于 301 到无前缀路径）。

### 1.3 路由清单（`src/App.jsx`）
`/`、`/quote`、`/products`、`/products/:productId`、`/category/:category`、`/custom`、`/quality`、`/contact`、`/faq`、`/checkout`、`/partner`、`/signup`（`/partner-signup`、`/partner/signup` 重定向到此）、`/terms`、`/privacy`、`/shipping`、`/after-sales`、`/feedback`、`/about`、`/blog`、`/blog/:slug`、`/bossx`（管理台）、`/blogadm`（文章编辑）、`/blogadm/preview`、`*`（404）。

## 2. 功能模块地图（含原子点归属）

| # | 模块 | 入口 | 关键依赖 | 原子用例前缀 |
| --- | --- | --- | --- | --- |
| 1 | 导航与全局外壳 | `Header.jsx`/`Footer.jsx`/`App.jsx` | 路由、购物车上下文 | `UI-` |
| 2 | 首页 | `src/pages/Home.jsx` | products API、COA 轮播、ResearchCarousel | `HOME-` |
| 3 | 产品列表与搜索 | `Products.jsx` | `/api/products`、URL 查询参数 | `CAT-` |
| 4 | 产品详情 | `Products.jsx` + `ProductResearchDetails.jsx` | catalog 字段、COA 记录、结构化数据 | `PDP-` |
| 5 | 分类页 | `CategoryPage.jsx` | `content/category-meta.json` | `CAT-` |
| 6 | 购物车（前端抽屉 + 服务端 carts） | `/api/cart/*` | D1 carts/cart_items/cart_aliases | `CART-` |
| 7 | 报价与询价 | `Quote.jsx`、`/api/quote-intent` | quoteCopy、运费接口 | `CHK-` |
| 8 | 结账 | `Checkout.jsx`、`/api/checkout/*` | 运费、优惠码、订单写入 | `CHK-` |
| 9 | 支付 | `payment-settlement.js`、`oxapay.js`、`webhook.js` | OxaPay、D1 payment_attempts | `PAY-` |
| 10 | 订单与后台 | `Admin.jsx`、`/api/admin/*` | orders/order_items | `ORD-`/`ADM-` |
| 11 | 分销体系 | `Affiliate.jsx`、`PartnerSignup.jsx`、`/api/partner/*` | partners/partner_codes/traffic_clicks | `PRT-` |
| 12 | COA（质量与检测） | `Quality.jsx`、`/api/coa-list`、`/api/coa-manifest` | R2 + coa_records | `COA-` |
| 13 | 内容（博客） | `Blog.jsx`、`/api/articles` | articles 表 + content/articles | `BLOG-` |
| 14 | 关于页 | `About.jsx` | about-images.json | `ABT-` |
| 15 | 运费引擎 | `/api/shipping/rates`、`_utils/shipping.js` | shipping_rate_cards、fx.js | `RATE-`/`FX-` |
| 16 | 静态与政策页 | Shipping/Terms/Privacy/FAQ/AfterSales/Feedback | i18n 文案 | `SITE-` |
| 17 | SEO 与预渲染 | `prerender.cjs`、middleware、sitemap | prerender-routes | `SEO-`/`PRE-` |
| 18 | 数据层与运维 | `sql/*`、`deploy.cjs`、`local-db.mjs` | wrangler、D1、R2 | `DB-`/`OPS-` |
| 19 | 安全与合规 | 鉴权、限流、CORS、RUO 声明、年龄门 | — | `SEC-` |

## 3. 关键业务规则速查（写用例的判定基准）

### 3.1 运费（`functions/_utils/shipping.js`）
- 服务费：`SHIPPING_MARKUP_USD = 5`，**每单只加一次**（拆包后仍只加一次）。
- 计价公式（单张卡）：`units = ceil((重量 − base_weight) / extra_weight_unit)`（按 0.001 kg 取整），`totalRmb = base_price_rmb + units × extra_price_rmb`，`amount = roundMoney(totalRmb / 汇率 + 5)`。
- 自动拆包：`parcels = ceil(重量 / max_weight_kg)`，每包重量均分（`weight / parcels`，保留 3 位小数），逐包按上面公式计价后求和，最后统一 +$5。
- 无上限卡（FedEx/UPS）：`max_weight_kg = NULL`，不拆包。
- 推荐顺序：`priority` 降序 → 价格升序 → 包裹数升序。当前 `priority = 100` 的三条：`FDX:US`、`BX:BR`、`BX:MX`，因此 US 必推 FedEx（即使更贵）、BR/MX 必推 BX。
- 停用卡：`is_active = 0` 的卡仍返回（`options` 末尾追加），`shippingFee:null`、`available:false`、`unavailableReason:'temporarily_suspended'`，前端用 `option.available === false`（Checkout.jsx:1837）置灰且不可选。
- 无卡国家：`manualQuote: true`、`manualQuoteReason: 'no_rate_for_destination'`，下单返回 **409**，文案含 "manual quote"。
- 响应字段陷阱：`functions/api/shipping/rates.js` 对 option 做显式白名单映射，新增字段必须同时加到该映射，否则 API 悄悄丢掉（`available`/`unavailableReason` 曾因此缺失）。
- 汇率：`getExchangeRate` 依次 Yahoo Finance → open-er-api.com → D1 `fx_rates(pair='USD/CNY')`；取不到时用兜底值并标记 `stale`。

### 3.2 优惠与佣金（`functions/_utils/partner-rules.js`、`checkout-service.js`）
- 默认费率：`DEFAULT_DISCOUNT_RATE = 0.10`、`DEFAULT_COMMISSION_RATE = 0.05`（site-config 覆盖优先）。
- `clampRate` 上限 `MAX_RATE = 0.2`，负数归 0。
- 自推荐（邮箱小写相同，或手机号去非数字后相同）→ `discountRate = 0`、`commissionRate = 0`、`blocked = true`。
- 店面积分（credit）与促销码互斥：`useCredit && promoCode` → 400。
- 折扣按**商品小计**计算，佣金按**折后小计**计算：`discountCents = round(baseSubtotal × rate)`，`commissionCents = round(subtotal × rate)`。

### 3.3 订单与支付状态机
- `payment_status`：`Pending` → `Paid` / `Underpaid` / `ManualPending`；已支付后写 `order_status = 'Confirmed'`、`confirmed_at`。
- `fulfillment_status`：默认 `Unfulfilled`；后台发货置 `Shipped`，并写 `carrier`、`tracking_number`。
- Webhook 必须幂等：同一 `payment_id` 重复回调不得重复加钱/重复发信（`payment_webhook_events` 去重）。
- 手工确认（`/api/admin/manual-confirm`）只允许在 `pending` 订单上执行。

### 3.4 限流
- 运费报价：`checkRateLimit(env, 'shipping-rate', ip, 120, 60)` → 每分钟 120 次，超出 429。
- 报价意图 `/api/quote-intent`：有独立限流，超限返回 `{status:'limited'}` 且 HTTP 429。
- 其余写接口按各文件内参数（写清在 03/04 章节用例中）。

## 4. 测试分层与执行顺序

| 层 | 工具 | 触发时机 | 耗时 | 覆盖 |
| --- | --- | --- | --- | --- |
| L0 静态校验 | `npm run validate:products`（prebuild 自动执行） | 每次提交 | ~3 s | 目录内容完整性（价格/规格/FAQ/COA） |
| L1 单元 | `node --test tests/*.test.mjs`（现有 4 个文件、38 条） | 每次提交 | ~2 s | 分销规则、分销接线、运费报价、费率卡数据 |
| L2 构建 | `npm run build` | 每次提交 | ~2 s | 打包、资源哈希、无 TS/JSX 语法错误 |
| L3 API 集成 | `curl` / Node 脚本直打本地或线上 `/api/**` | 每日 / 发布前 | ~10 min | 报价、下单、webhook、管理端 |
| L4 端到端 | Playwright（`scripts/*.mjs` 里的浏览器脚本可复用） | 发布前 | ~20 min | 全流程点选 |
| L5 线上冒烟 | `01-smoke-p0.md` 手工或脚本 | 每次部署后 | ~15 min | 关键链路可用性 |

## 5. 环境与数据准备

- **本地前端**：`npm run dev`（Vite，默认 5173/8080）。注意：**`vite dev` 不托管 `functions/`**，`/api/*` 会落到 history fallback 返回 HTML——依赖 API 的用例不能在纯 vite dev 下验证。
- **本地全栈**：`wrangler pages dev dist --persist-to <dir>`（需先 `npm run build`）；本地 D1 文件在 `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/`，可用 `scripts/local-db.mjs` 初始化。
- **线上**：https://pepmake.com（Cloudflare Pages，分支 `master`）。线上 D1 用 `node node_modules/wrangler/bin/wrangler.js d1 execute pepmake-db --remote --command "..."` 查询（本机 `npx wrangler` 会因路径含空格报错）。
- **测试数据**：至少需要 1 个正常产品（`retatrutide` 类目页存在且被探针引用）、1 个无运费卡国家（`XA`）、1 个停用卡国家（`MX`、`IL`）、1 个分销码、1 个已支付订单、1 个待确认订单。

## 6. 缺陷分级与发布门槛

- **P0 阻断**：下单/支付/运费计算错误、金额不一致、越权读写、线上白屏、SEO 快照丢失 → 必须修复才能发布。
- **P1 严重**：主要页面功能不可用、文案错误导致歧义、移动端布局破坏。
- **P2 一般**：次要交互、样式细节、非关键文案。
- **发布门槛**：L0–L2 全绿 + `01-smoke-p0.md` 全部通过 + 部署后 4 个探针页面（`/`、`/products/retatrutide`、`/about`、`/quote`、`/blog`）均为已渲染 HTML。

## 6.5 已知缺口与待确认（执行时以实测回填）

| 来源 | 问题 | 影响 |
| --- | --- | --- |
| 单元测试 | `partner-wiring.test.mjs` 断言 `Checkout.jsx` 含 `!referrerCode.trim() && !loggedPartner`，当前代码不含 → **1 条失败（37/38）** | 合入前必须转绿 |
| 数据层 | `sql/cloudflare_d1_schema.sql` 整库快照**不含** `coa_records`、`fx_rates`、`site_config`、`rate_limits` | 用快照重建库会导致 COA/汇率/限流/站点配置走降级 |
| 数据层 | `site_config` / `rate_limits` 无建表 SQL，分别靠 `local-db.mjs` 与 `rate-limit.js` 运行时创建 | 生产建表来源不明 |
| 运维 | `wrangler.toml` 无 `[triggers]`，`recover-abandoned.js` 的 `scheduled` 是否被触发未知 | 未触发则放弃订单永不恢复 |
| 交易 | cart `PATCH` 缺省 `version`、小写国家码、`< > { }` 清洗、非法 code 返 400/404、webhook 缺 currency 默认值、不足额文案、track-click 主码字段、停用档位能否被 `preferredId` 选中 | 8 处行为无法从代码唯一判定 |
| 前台 | 未知 blog slug 是回退列表还是 404；COA PDF iframe 移动端未实测 | 用例只断言不崩溃 |

## 7. 回归矩阵（改哪里必测哪里）

| 改动区域 | 必测用例 |
| --- | --- |
| 运费卡 / `shipping.js` | RATE 全部、CHK-04x、PAY-01x、SMK-02x |
| 结账 / 支付 | CHK 全部、PAY 全部、ORD-00x、SMK-03x |
| 分销规则 | PRT 全部、CHK-03x、ADM-02x |
| 产品目录内容 | CAT、PDP、COA、PRE-00x（预渲染数量与 sitemap） |
| 预渲染 / SEO | SEO、PRE 全部、OPS-03x |
| 数据表结构 | DB 全部、OPS-01x、回滚演练 |
| 前端组件/样式 | UI、HOME、CAT、PDP 的响应式与可访问性用例 |
