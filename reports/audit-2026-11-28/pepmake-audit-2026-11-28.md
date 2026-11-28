# PEPMAKE 线上站审计报告（2026-11-28）

- 站点：https://pepmake.com（Cloudflare Pages + Functions，D1，R2）
- 审计时间：2026-11-28 上午（UTC+8），全部为普通访客的低频只读请求
- 浏览器：Playwright Chromium（无头模拟，非真机）；视口 320×640、390×844、768×1024、1024×768、1440×900、844×390（横屏）
- 代码基线：本地仓库 `F:\deomo`，分支 `fix/audit-2026-11-27`，**工作区 49 个文件未提交**，master 停在 `a42e7e5`；线上 bundle 为 `index-DVOVxYbb.js`。代码结论基于工作区，与已部署版本可能不一致，涉及线上行为一律以 HTTP/浏览器证据为准。
- 约束：生产站与仓库只读；未创建订单、未提交表单、未发邮件、未上传文件、未做高频扫描。

## 一、结论

**可以确认没有问题的部分**：技术 SEO 基础面（128 条 sitemap 全部 200、canonical 自洽、查询参数正确收敛、robots 与 noindex 分工正确）、多端布局（42 个页面×视口组合 0 横向溢出、0 console error、0 资源失败）、核心购物链路（搜索→规格切换→加购→改量→删除→刷新、金额与运费计算）、安全响应面（无源码/环境文件泄露、前端 bundle 无密钥、后台接口 401、CORS 收敛、Cookie 三属性齐全、支付回调 HMAC 校验与服务端金额校验、结账幂等键）。

**最紧急的 5 件事**：

1. **部署与仓库脱节（P1，已确认）**：49 个文件仍是未提交状态，master 落后于线上产物。任何人下次从 master 重新部署，本次全部修复会回滚。
2. **支付与订单闭环无法证明（P1，受限未验证）**：只读约束下未创建订单，OxaPay 成功/失败/取消/超时、回调重放、订单恢复页均未实测。
3. **年龄门键盘可达性（P2，已确认）**：焦点不进入对话框，Tab 可逃到背后页面的 Skip link/导航；对纯键盘用户，21+ 与 under-21 两个出口要靠多按几次 Tab 才能碰到。
4. **结账页支付方式与运费表达（P2，已确认）**：地址步不显示任何支付方式，用户看到 Total 仍不知道只能加密货币支付；运费行直接暴露内部费率公式 `HK FedEx Priority Express ($71.00 / 0.5kg + $10.00 / 0.5kg)`。
5. **小屏可读性与触控（P3，已确认）**：320px 首页三处规格文字 10.2px；结账输入框高 42px（低于 44px）。

**尚未验证的关键环节**：Google 实际索引与年龄门内容隐藏的影响（无 GSC 权限）、真实缺货商品的前端降级、邮件本轮触发与认证头、真机与 Safari/iOS 表现、后台订单/邮件状态一致性。

## 二、问题清单

> 状态：已确认 / 疑似 / 受限未验证。复现均为普通访客只读操作。

| ID | 优先级 | 状态 | 问题 | URL / 环境 | 复现步骤 | 预期 / 实际 | 证据 | 影响 | 修复建议 | 验收标准 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-01 | P1 | 已确认 | 线上产物与仓库 master 不一致，修复未提交 | 仓库 `F:\deomo`；线上 `index-DVOVxYbb.js` | `git status --porcelain` / `git log -1` | 期望：线上 = 某个 commit。实际：49 个修改未提交，master 仍为 a42e7e5 | `recon.json`、git 输出 | 下次部署/回滚丢修复；无法追溯线上版本 | 按主题拆 3 个 commit（SEO/安全头、A11y/UI、邮件与库存）合并 master 并打 tag | `git status` 干净；tag 与线上 bundle 哈希对应 |
| PAY-01 | P1 | 受限未验证 | 支付与订单状态机未做端到端验证 | /checkout → OxaPay | 需在沙箱创建订单、模拟成功/失败/取消/超时并回跳 | 期望：状态与页面一致、无重复订单。实际：未执行（只读约束，无沙箱授权） | 代码：`checkout-service.js` 幂等键、`webhook.js` HMAC/金额校验（静态） | 资金链路风险不可量化 | 用 OxaPay 测试商户号跑 5 场景 + 回调重放 3 次 | 5 场景状态正确；重放不产生第二笔发货；页面与 D1 一致 |
| A11Y-01 | P2 | 已确认 | 年龄门未把焦点移入对话框，也未做焦点陷阱 | https://pepmake.com/（390×844） | 首访 → 连按 6 次 Tab | 期望：焦点进入 dialog 内并循环。实际：首次 Tab 到 "I am 21+"，第 4 次 Tab 落到背后 "Skip to content"，第 5 次到 Logo | `shots/`、GATE-TAB 记录 | 键盘/读屏用户会误入被遮挡内容；合规门槛交互不完整 | 挂载时 focus 首个按钮；`keydown` 捕获 Tab 在 dialog 内循环；背景 `inert` | Tab 循环不越界；`document.activeElement` 始终在 dialog 内；Esc 行为有明确说明 |
| BIZ-01 | P2 | 已确认 | 结账地址步不告知可用支付方式，运费行暴露内部费率公式 | /checkout 1440×900、390×844 | 加购 AOD-9604 → 进结账 → 选 United States | 期望：明确 "Crypto via OxaPay only"；运费行人类可读。实际：页面无任何支付方式字样；运费显示 `($71.00 / 0.5kg + $10.00 / 0.5kg)`；总额 $156 = 85 + 71 正确 | `shots/checkout-quote-us-1440.png`、flows.json | 用户在确认总额前不知道只能加密货币，弃单与客服成本上升；暴露定价结构 | 地址步加 "Payment method: Crypto (OxaPay) — only method available"；运费改为 "FedEx Priority Express · 0.12 kg — $71.00" | 首屏可见支付方式；运费行不含公式；总额仍等于小计+运费 |
| A11Y-02 | P3 | 已确认 | 320px 首页规格文字 10.2px | https://pepmake.com/ 320×640 | 打开首页，查看指标条 | 期望 ≥12px。实际：`99.82% HPLC`、`10 vials / kit`、`<0.05 EU/mg` 均 10.2px | matrix.json `small` | 小屏阅读困难，老年用户尤甚 | 指标文字提到 12–13px 或改为两行布局 | 320px 下正文类文字 ≥12px |
| A11Y-03 | P3 | 已确认 | 320px 结账输入框高 42px | /checkout 320×640 | 打开结账，量 6 个 `.form-input` | 期望 ≥44px。实际：246×42 | matrix.json `smallTaps` | 触控命中率下降 | input 最小高度 44px（padding 12px） | 全部输入 ≥44px |
| SEO-01 | P2 | 受限未验证 | 年龄门内容在 HTML 中被 `data-age-gate` 隐藏，索引表现未知 | 全站快照 | 取原始 HTML，检查 `html[data-age-gate]` 与可见文本 | 期望：爬虫可读正文。实际：HTML 含 3863 字符正文，但根节点带 age-gate 守卫，需 JS 决策后才可见；无 GSC 数据 | recon + 原始 HTML | 可能被判定为隐藏内容/低质量索引；无法证实 | 在 GSC 用 URL 检查 + 渲染截图对比；必要时给爬虫 UA 直出无遮罩快照（需评估 cloaking 风险） | GSC 渲染截图可见完整 PDP 内容；索引覆盖与提交数一致 |
| SEO-02 | P3 | 已确认 | `/cart` 返回 404，无到目录/抽屉的重定向 | https://pepmake.com/cart | 直接访问 | 期望：301 到 /products 或渲染抽屉。实际：404 noindex 页 | recon.json `pages` | 旧书签/外部链接流失 | `_redirects` 加 `/cart /products 301` | /cart 301 且落地页正常 |
| SEO-03 | P3 | 已确认 | 缺 apple-touch-icon / manifest；favicon 仅 SVG | /apple-touch-icon.png、/site.webmanifest | 请求图标 | 期望：iOS 主屏图标可用。实际：apple-touch 404；favicon 为 `/r2/favicon.svg`（200） | recon + head 链接 | iOS 添加到主屏无图标，社媒头像兜底差 | 补 180×180 PNG 与 webmanifest | 两文件 200，iOS 主屏显示图标 |
| SEO-04 | P3 | 已确认 | 静态路径软 404：不存在的 `.js`/`favicon.ico` 返回 200 HTML | /assets/anything.js、/favicon.ico | 请求不存在的资源 | 期望：404。实际：200 `text/html` 壳页（3824/2710 字节） | recon 头部 | 监控误判、CDN 缓存错误内容、浏览器控制台噪音 | middleware 对 `/assets/*`、`*.ico`、`*.map` 未命中直接 404 | 未知静态资源 404 JSON/空体 |
| SEC-01 | P3 | 已确认 | 未取得 Cookie 同意前已加载 Cloudflare Insights beacon | 全站 | 首次访问，看 Network | 期望：同意后加载。实际：HTML 内直接注入 `static.cloudflareinsights.com` | 原始 HTML | 欧盟/英国访客合规瑕疵 | CF 后台关闭自动注入，改为同意后动态加载 | 未同意时无第三方请求 |
| SEC-02 | P3 | 已确认 | 缺 `/.well-known/security.txt` | 同左 | 直接访问 | 期望：安全联系渠道。实际：404 | 探测 | 漏洞上报无标准入口 | 增加 security.txt（Contact、Expires） | 200 text/plain |
| PERF-01 | P3 | 已确认 | 桌面结账 CLS 0.084（接近 0.1 阈值） | /checkout 1440×900 | 加购后进结账测 CLS | 期望 <0.1 且稳定。实际 0.084；其余页面 0–0.021 | perf.json | 轻微视觉跳动 | 为报价区预留高度或骨架 | 连续 5 次 CLS <0.05 |
| BIZ-02 | P3 | 受限未验证 | 真实缺货（`out_of_stock`）前端降级未验证 | /api/products、PDP | 需将某 spec 改为 out_of_stock | 期望：隐藏该规格、availability 变 OutOfStock。实际：线上全部 in_stock，未触发 | flows.json、API 返回 | 缺货时可能仍显示可购 | 测试库改一条 spec 验证后再回滚 | 缺货 spec 不可加购；JSON-LD 同步 |

### 已确认的正面证据（不再列为问题）

- **索引面**：sitemap 128 条全部 200；`/blog` 大小写 301→200 正常；`/es`、`/es/products` 301 到英文（与 "English-only" 策略一致，hreflang 缺失属预期）；`/checkout` 响应头 `X-Robots-Tag: noindex, follow`；`/admin`、`/bossx`、`/blogadm` 均 `noindex, nofollow`；查询参数页 canonical 收敛到无参 URL。
- **结构化数据**：PDP `Product + AggregateOffer`（lowPrice 85 / highPrice 160 / offerCount 2 / USD / InStock / priceValidUntil 2026-12-27），与 API 价格一致；另含 Organization、WebSite、BreadcrumbList、FAQPage，共 5 个块。
- **快照一致性**：普通请求与 `x-prerender-fresh: 1` 请求均为 200；快照 30–39KB 含完整正文（3863 字符可见文本），非空壳；AOD-9604、Epitalon、TB-500 三个历史 404 商品现已 200。
- **多端**：42 组合 0 横向溢出、0 console error、0 请求失败；320–1440 与横屏均无遮挡关键操作。
- **购物车逻辑**：同规格重复加购合并为 2 件 $170；数量 + 变 3 件 $255；Remove 后回空态；刷新后本地无残留脏数据；规格切换 85→160 时单价、每瓶价、加购行文案同步。
- **安全响应面**：`/.env`、`/wrangler.toml`、`/package.json`、`/.git/HEAD` 均 404；12 个前端 bundle 仅命中 "OXAPAY" 文案，无 `re_`、`sk_`、AKIA、私钥、PayPal/Wise 收款串；`/api/admin/orders`、`/api/partner/dashboard` 401 JSON；`/api/*` CORS 固定 `https://pepmake.com`；购物车 Cookie `HttpOnly; Secure; SameSite=Lax`；联系表单限流 5 次/10 分钟。
- **支付实现（静态审查）**：金额与运费全部服务端按 D1 费率重算；`checkout_attempt_id` + pending 订单复用做幂等；webhook HMAC-SHA512 + `timingSafeEqualHex` + 金额/币种校验 + 事件键去重。
- **性能**：首页移动端 TTFB 421ms / FCP 700ms / LCP 752ms / CLS 0；PDP 移动 433/756/756/0；桌面首页 382/716/744/0；慢 4G（4× CPU + 150ms RTT）首页 LCP 2.92s、PDP 2.92s。第三方仅 Cloudflare Insights。

## 三、覆盖清单

**已测页面**：`/`、`/products`、`/products/aod-9604`、`/products/epitalon`、`/products/tb-500`、`/category/metabolic-research`、`/category/lab-supplies`、`/blog`、博客文章（大小写两版）、`/faq`、`/contact`、`/about`、`/shipping`、`/terms`、`/privacy`、`/quality`、`/checkout`、`/cart`、`/es`、`/es/products`、`/admin`、`/bossx`、`/blogadm`、`/products/does-not-exist-123`、`/blog/does-not-exist-123`、`/random-page-xyz`，另加 sitemap 128 条全量状态扫描。

**已测设备/视口**：Chromium 无头，320/390/768/1024/1440 + 844×390 横屏（模拟，非真机）；未测 iOS Safari、Android Chrome 真机、Windows 高 DPI。

**已测交互**：搜索（命中/无结果/Clear）、分类 chip、规格切换（鼠标+键盘）、加购合并、数量增减、删除、刷新持久化、返回/前进、深层链接、404 页、结账国家选择与运费/总额、无效优惠码、表单 label/aria-invalid/role=alert、skip link、购物车 Esc、年龄门 under-21 出口、Tab 顺序。

**未覆盖（原因）**：支付沙箱 5 场景（无沙箱授权，只读约束）；真实下单与重复提交（会写生产订单）；邮件本轮触发与收件箱认证头（只读 + Resend key 已轮换，仅保留昨日 delivered 证据与今日 DNS 复核）；缺货降级（需改生产库）；GSC 索引/覆盖率（无权限）；后台订单与邮件一致性（需登录后台）；文件上传与访问控制（需测试账号）；压力/并发（避免高频）。

**证据文件**（均在 `F:\deomo\reports\audit-2026-11-28\`）：`recon.json`（状态矩阵/headers/JSON-LD/DNS）、`matrix.json`（42 组合）、`flows.json`（商务交互）、`perf.json`（性能）、`recon.ps1`、`matrix.mjs`、`flows.mjs`、`perf.mjs`、`misc.mjs`、`shots/`（38 张截图，含 `checkout-quote-us-1440.png`、`pdp-pack-open-1440.png`、`cart-spec-switch-1440.png`、`w320-*.png`、`landscape390-*.png`）。

## 四、修复与复测顺序

1. **提交并打 tag（P1）**：按主题拆 3 个 commit 合入 master，tag 指向线上 bundle 哈希；此后所有部署从 tag 出。
2. **支付闭环（P1）**：接 OxaPay 测试商户，跑成功/失败/取消/超时 + 回调重放 3 次 + 断网回跳；核对 D1 `orders.payment_status`、邮件、页面三者一致；记录订单号脱敏后入报告。
3. **年龄门焦点（P2）**：初始 focus + 焦点陷阱 + 背景 `inert`；复测 6 次 Tab 不越界。
4. **结账表达（P2）**：支付方式前置说明 + 运费行去公式；复测 390/1440 首屏可见。
5. **SEO 验证（P2）**：GSC URL 检查抓渲染截图，确认年龄门下 PDP 正文可见；如需直出快照，先评估 cloaking 风险再实施。
6. **P3 批次**：`/cart` 301、apple-touch-icon/manifest、静态软 404、security.txt、同意前 analytics、320px 字号与 44px 输入高度、CLS 预留高度。

复测标准：每条修复需附「修复前/后」同一 URL、同一视口的截图或响应片段；P1 项需连续 3 次复现通过；所有金额断言必须给出「页面数字 = 接口数字 = D1 数字」三方对照。

*审计过程未修改生产站、未写入仓库代码；本报告为唯一新增产物。*
