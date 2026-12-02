# P0 冒烟测试用例（每次发布前后必跑）

> 目标：15 分钟内判断“这次发布能不能留”。全部为 P0；任何一条失败即视为阻断。
> 执行环境：线上 https://pepmake.com（发布后）+ 本地 `wrangler pages dev`（发布前）。
> 记录格式：`SMK-xxx ✅/❌ 实测值`。

## A. 构建与静态校验（发布前，本地）

### SMK-001 产品目录校验脚本通过
- 优先级：P0 ｜ 类型：数据一致性 ｜ 涉及代码：`scripts/validate-import-catalog.mjs`、`npm run validate:products`
- 前置条件：仓库为待发布 commit，依赖已安装
- 步骤：1) `cd F:/deomo` 2) `npm run validate:products`
- 预期结果：退出码 0；输出无 `✗`/`MISSING`；100 个产品全部具备价格、规格、FAQ、COA 引用
- 自动化建议：CI 直接判定 exit code

### SMK-002 生产构建成功且产物完整
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`npm run build`
- 前置条件：本地仓库已切到待发布 commit，依赖已安装（npm install）。
- 步骤：1) `npm run build` 2) 检查 `dist/index.html` 引用的 `/assets/index-<hash>.js` 是否存在
- 预期结果：构建 exit 0；`dist/assets/index-*.js` 存在；`dist/prerender/` 至少 1 个 html
- 自动化建议：断言文件存在 + 非空

### SMK-003 单元测试全绿
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`tests/` 下 4 个文件（`partner-rules`、`partner-wiring`、`shipping-quote`、`shipping-rate-cards`）
- 前置条件：本地仓库已切到待发布 commit，依赖已安装（npm install）。
- 步骤：1) `node --test tests/*.test.mjs`（**不要**写 `node --test tests/`，Node 24 会把目录当模块解析而报错）
- 预期结果：`tests 38`、`pass 38`、`fail 0`
- 当前实测（2026-12-02）：`pass 37 / fail 1`，失败项为 `partner-wiring.test.mjs` 的 “checkout offers the partner CTA when no referral is attached”——断言 `Checkout.jsx` 中存在 `!referrerCode.trim() && !loggedPartner`，说明该文件正在被改（分销 CTA 条件），属**已知未完成改动**，合入前必须转绿
- 自动化建议：解析 TAP 摘要

## B. 线上基础可用性（发布后）

### SMK-010 首页 200 且为已渲染 HTML
- 优先级：P0 ｜ 类型：功能/SEO ｜ 涉及代码：`/`、`functions/_middleware.js`
- 前置条件：当前 commit 已部署到 https://pepmake.com，可直接访问线上。
- 步骤：1) `curl -sI https://pepmake.com/` 2) `curl -s https://pepmake.com/` 检查含 `<h1` 与站点标题
- 预期结果：HTTP 200；HTML 含真实内容（非 `<div id="root"></div>` 空壳）；含 PEPMAKE 字样
- 自动化建议：`isRenderedHtml()` 同款断言

### SMK-011 关键路由全部 200
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：路由表 `src/App.jsx`
- 前置条件：当前 commit 已部署到 https://pepmake.com，可直接访问线上。
- 步骤：依次请求 `/products`、`/products/retatrutide`、`/quality`、`/about`、`/blog`、`/custom`、`/contact`、`/faq`、`/shipping`、`/terms`、`/privacy`
- 预期结果：全部 200；无 5xx；页面含对应 h1
- 自动化建议：脚本批量 curl 断言状态码

### SMK-012 未知路径返回 404 而不是空白
- 优先级：P0 ｜ 类型：异常 ｜ 涉及代码：`<Route path="*" element={<NotFound />} />`
- 前置条件：当前 commit 已部署到 https://pepmake.com，可直接访问线上。
- 步骤：访问 `/this-page-does-not-exist`
- 预期结果：显示 NotFound 页面（含返回首页入口），不是白屏、不是首页内容
- 自动化建议：断言页面含 404 文案

### SMK-013 产品接口返回 100 个产品
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`GET /api/products`
- 前置条件：当前 commit 已部署到 https://pepmake.com，可直接访问线上。
- 步骤：`curl -s https://pepmake.com/api/products | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(Array.isArray(j)?j.length:(j.products||[]).length)})"`
- 预期结果：数量 = 100；每个对象含 `name`、`category`、价格字段
- 自动化建议：JSON schema 断言

### SMK-014 预渲染探针 5 条全部为已渲染 HTML
- 优先级：P0 ｜ 类型：SEO ｜ 涉及代码：`scripts/deploy.cjs` 第 191 行探针
- 前置条件：当前 commit 已部署到 https://pepmake.com，可直接访问线上。
- 步骤：对 `/`、`/products/retatrutide`、`/about`、`/quote`、`/blog` 直接 `curl -s`（不要带 `x-prerender-fresh`，该头会强制走实时渲染）
- 预期结果：5 条均返回含真实正文的 HTML（去标签可见字符 > 1500）且含 `<h1>`；`/quote` 含 `id="q-guide-title"`
- 自动化建议：deploy 脚本已内置，人工复核输出

## C. 运费与结账（金额类必须精确）

### SMK-020 美国 0.5kg 推荐 FedEx
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`GET /api/shipping/rates?country=US&weight=0.5`、`shipping.js` 排序
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：调用接口
- 预期结果：`success:true`；`options` 含 4 条（FDX/UPS/QC/BX）；首选（`recommendedId` 或 options 首项）= `FDX:US:2026-12-01`；即使 BX 更便宜也不得推 BX
- 自动化建议：断言卡键与排序

### SMK-021 巴西 2.5kg 自动拆包且推荐 BX
- 优先级：P0 ｜ 类型：边界 ｜ 涉及代码：同 SMK-020
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：`country=BR&weight=2.5`
- 预期结果：BX 选项 `packageCount=2`、`packageMaxWeightKg=2`；推荐 BX；总价 = 两包合计（`480 + ceil((1.25-0.5)/0.5)×160 = 800` 元/包 ×2 → 按汇率 +$5）
- 自动化建议：复用 `tests/shipping-rate-cards.test.mjs` 的 money() 断言

### SMK-022 墨西哥 1kg 推荐 BX 且 QC 显示暂不可用
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：费率卡 `QC:MX:2026-12-01`(`is_active=0`)
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：`country=MX&weight=1`
- 预期结果：`options` 共 4 条且推荐 BX；QC 选项存在，`shippingFee:null`、`available:false`、`unavailableReason:'temporarily_suspended'`、`notes` 含 suspended 说明
- 说明：`available`/`unavailableReason` 由 `functions/api/shipping/rates.js` 的 option 白名单输出；曾因漏这两个字段导致前端把停用线路当可用（已修）
- 自动化建议：断言字段

### SMK-023 无费率国家返回人工报价
- 优先级：P0 ｜ 类型：异常 ｜ 涉及代码：`manualQuote` 分支
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：`country=XA&weight=1`
- 预期结果：`manualQuote:true`、`manualQuoteReason:'no_rate_for_destination'`、`shippingFee:null`、`options:[]`、`recommendedServiceId:null`
- 自动化建议：断言字段

### SMK-024 运费接口限流 120 次/分钟
- 优先级：P0 ｜ 类型：异常/安全 ｜ 涉及代码：`functions/api/shipping/rates.js:12`
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：同一 IP 60 秒内并发 130 次请求
- 预期结果：前 120 次 200，其后返回 429 且 body 含限流提示
- 自动化建议：脚本限速压测；注意别影响生产，用本地环境

### SMK-025 结账页运费金额与接口一致
- 优先级：P0 ｜ 类型：数据一致性 ｜ 涉及代码：`Checkout.jsx:377`、`shippingSelection.js`
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：1) 加购 1 件 10mg 产品 2) 国家选美国 3) 记录页面显示运费 4) 对照 `/api/shipping/rates` 返回的选中项价格
- 预期结果：两者完全一致（含 `+$5` 手续费）；默认选中项 = 推荐项
- 自动化建议：Playwright 抓 DOM 文本与接口 JSON 比对

### SMK-026 停用线路在结账页不可选
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`Checkout.jsx` suspended 分支
- 前置条件：线上已部署；可用 curl 直连 /api/shipping/rates，无需登录。
- 步骤：国家选墨西哥，观察 QC 专线选项
- 预期结果：该选项置灰（`disabled`/`aria-disabled=true`）、价格为 `—`、标注暂不可用；点击不改变选中态
- 自动化建议：断言 `disabled` 属性与 class

## D. 购物车与下单

### SMK-030 加入购物车并刷新后仍在
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/api/cart/sync`、`carts/cart_items`
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：1) 产品页加入购物车 2) 刷新 3) 打开购物车抽屉
- 预期结果：条目与数量保留；金额 = 单价 × 数量；服务端 `carts` 有对应记录
- 自动化建议：Playwright + 直接查 D1

### SMK-031 购物车数量边界
- 优先级：P0 ｜ 类型：边界 ｜ 涉及代码：`[sessionId].js` 更新分支
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：1) 数量改为 0 2) 改为负数 3) 改为 999 4) 改为 1.5
- 预期结果：0 触发删除；负数/小数被拒（4xx 或回退原值）；999 按库存上限截断或拒绝
- 自动化建议：API 直调断言

### SMK-032 结账必填校验拦截
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`Checkout.jsx` 表单校验
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：留空邮箱/电话/地址，点击提交
- 预期结果：前端阻止提交并逐项提示；不产生订单记录
- 自动化建议：断言无网络请求或 400

### SMK-033 无效邮箱与电话被拒
- 优先级：P0 ｜ 类型：异常 ｜ 涉及代码：`checkout-service.js` 校验
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：邮箱填 `a@`、电话填 `123`
- 预期结果：返回 400 且错误信息指明字段；订单不落库
- 自动化建议：API 直调

### SMK-034 优惠码与积分互斥
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`creditGuard`
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：勾选“使用积分”并填促销码后提交
- 预期结果：返回 400，提示不能同时使用；订单不落库
- 自动化建议：API 直调断言 400

### SMK-035 自推荐不产生折扣与佣金
- 优先级：P0 ｜ 类型：权限/数据一致性 ｜ 涉及代码：`partner-rules.js`
- 前置条件：线上或本地全栈环境；已登录可用测试账号，购物车为空。
- 步骤：用分销商本人邮箱下单并使用自己的码
- 预期结果：`discountRate=0`、`commissionCents=0`；订单金额为原价
- 自动化建议：单元测试已覆盖，另补一次真实下单核对

## E. 支付与订单

### SMK-040 Webhook 幂等
- 优先级：P0 ｜ 类型：数据一致性 ｜ 涉及代码：`/api/checkout/webhook`、`payment_webhook_events`
- 前置条件：本地全栈环境（wrangler pages dev）或预发环境；有可操作的测试订单。
- 步骤：对同一 `payment_id` 连续投递两次成功回调
- 预期结果：首次订单转 `Paid`/`Confirmed`；第二次不重复改状态、不重复发信、不重复佣金
- 自动化建议：本地模拟两次 POST，比对 orders 表与事件表行数

### SMK-041 错误签名被拒
- 优先级：P0 ｜ 类型：安全 ｜ 涉及代码：HMAC 校验
- 前置条件：本地全栈环境（wrangler pages dev）或预发环境；有可操作的测试订单。
- 步骤：伪造 `OXAPAY_WEBHOOK_SECRET` 不匹配的签名投递
- 预期结果：返回 4xx，订单状态不变
- 自动化建议：API 直调

### SMK-042 后台订单发货写入运单
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/api/admin/orders`
- 前置条件：本地全栈环境（wrangler pages dev）或预发环境；有可操作的测试订单。
- 步骤：后台选择已支付订单，填 carrier 与 tracking，提交
- 预期结果：`fulfillment_status='Shipped'`，`carrier`/`tracking_number` 落库，邮件含追踪链接
- 自动化建议：API + D1 断言

## F. 分销与内容

### SMK-050 分销注册与登录
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/api/partner/signup`、`/login`
- 前置条件：线上环境；已准备测试分销账号与一个有效批次号。
- 步骤：1) 提交新分销申请 2) 用生成的码登录看板
- 预期结果：注册 200 且返回码；未激活账号登录被拒（明确提示）；登录后 dashboard 返回点击/佣金数据
- 自动化建议：API 直调

### SMK-051 COA 查询可用
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/quality`、`/api/coa-list`
- 前置条件：线上环境；已准备测试分销账号与一个有效批次号。
- 步骤：1) 打开 `/quality` 2) 输入存在的批次号查询 3) 输入不存在批次
- 预期结果：命中时展示报告并可打开 PDF；未命中显示“未找到”而不是报错
- 自动化建议：断言 DOM 文案 + 接口返回

### SMK-052 博客列表与文章详情
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/blog`、`/api/articles`
- 前置条件：线上环境；已准备测试分销账号与一个有效批次号。
- 步骤：1) 打开列表 2) 点开任一文章 3) 访问不存在的 slug
- 预期结果：列表 ≥ 35 篇；详情标题/正文渲染正确；不存在 slug 显示未找到
- 自动化建议：断言 h1 与条数

### SMK-053 关于页关键内容完整
- 优先级：P0 ｜ 类型：功能 ｜ 涉及代码：`/about`
- 前置条件：线上环境；已准备测试分销账号与一个有效批次号。
- 步骤：打开 `/about`，检查六节顺序与文案
- 预期结果：h2 依次为 The Company Behind PEPMAKE / Catalogue, Custom Work and Delivery / Inside the Production and Release Environment / See the Process on Film / Checked, Labelled and Stored Before It Ships / Talk to Us；无 Tide Lab、无物流合作伙伴板块
- 自动化建议：Page.\$\$eval('h2') 断言数组

### SMK-060 年龄门与 Cookie 同意
- 优先级：P0 ｜ 类型：功能/合规 ｜ 涉及代码：`AgeGate.jsx`、`CookieConsent.jsx`
- 前置条件：浏览器已清空 local storage/cookies；桌面与移动视口各一。
- 步骤：1) 清空本地存储后首次访问 2) 点 “I am 21 or older — Enter”
- 预期结果：未确认前弹层阻挡交互；确认后同会话不再出现；Cookie 条可接受/拒绝并记住选择
- 自动化建议：localStorage 断言

### SMK-061 移动端 390px 无横向溢出
- 优先级：P0 ｜ 类型：兼容性 ｜ 涉及代码：全站 CSS
- 前置条件：浏览器已清空 local storage/cookies；桌面与移动视口各一。
- 步骤：390×844 视口打开 `/`、`/products`、`/about`、`/checkout`
- 预期结果：`document.documentElement.scrollWidth <= 390`；无元素溢出屏幕；关键按钮可点击
- 自动化建议：Playwright 断言 scrollWidth

### SMK-062 sitemap 与 robots 正常
- 优先级：P0 ｜ 类型：SEO ｜ 涉及代码：`public/sitemap.xml`、`public/robots.txt`
- 前置条件：浏览器已清空 local storage/cookies；桌面与移动视口各一。
- 步骤：请求两文件
- 预期结果：均为 200；sitemap 含产品与文章 URL 且与 prerender 路由数量一致；robots 未误屏蔽主站
- 自动化建议：解析 XML 计数
