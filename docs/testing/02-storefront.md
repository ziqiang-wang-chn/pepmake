# 02 前台店面测试用例（Storefront: src/pages + src/components + 路由）

> 范围：F:/deomo 的 Vite+React 前台（pepmake.com）。仅覆盖浏览器端页面、组件与路由行为；后台管理端（/bossx、/blogadm 等）与 Quote 报价器不在本章内，/partner 仅覆盖其面向访客的落地页。
> 依据：直接阅读 src/App.jsx、src/pages/*、src/components/*、src/i18n/index.jsx、src/config/locales.js 等源码；不臆造字段与文案。

## 一、覆盖范围与统计

### 1.1 模块清单

| 模块组 | 覆盖内容 | 用例数 |
|---|---|---|
| ROUTE | 路由表、未知路径、旧语言前缀、深链 | 7 |
| NAV | 顶部导航、Resources 下拉、移动抽屉、主题切换、搜索弹窗 | 7 |
| AGE | 年龄 / 研究用途门 | 6 |
| COOKIE | Cookie 同意条与偏好 | 7 |
| HOME | 首页 hero、证据区、COA 轮播、咨询与反馈区 | 10 |
| HOT | 热门肽与研究卡片（首页 Top-Trending） | 5 |
| PLP | /products 搜索、分类、排序、分页、空结果 | 12 |
| PDP | 商品详情弹窗、深链、加购 | 10 |
| COA | /quality COA 查询、筛选、未命中、manifest 失败 | 11 |
| BLOG | /blog 列表、文章、slug 未命中 | 6 |
| INFO | /about、/shipping、/after-sales、/terms、/privacy | 7 |
| FAQ | /faq 分类与折叠 | 6 |
| FORM | /contact 联系表单、/feedback 反馈 | 8 |
| PARTNER | /partner 合作页、/signup 注册 | 5 |
| NF | 404 与异常兜底 | 4 |
| RWD | 响应式断点、横向溢出、可访问性 | 7 |
| SEO | title/description/canonical/JSON-LD/robots | 7 |

合计 **125 条**，分布在 17 个模块组。

### 1.2 按优先级分布

| 优先级 | 数量 | 说明 |
|---|---|---|
| P0 | 36 | 打不开 / 数据错 / 无法下单 / SEO 全面失效 |
| P1 | 56 | 关键交互与展示错误 |
| P2 | 33 | 体验细节、边界文案、次要 SEO |

### 1.3 按类型分布

| 类型 | 数量 |
|---|---|
| 功能 | 69 |
| SEO | 12 |
| 异常 | 14 |
| 边界 | 10 |
| 数据一致性 | 7 |
| 兼容性 | 5 |
| 性能 | 4 |
| 可访问性 | 2 |
| 安全 | 1 |
| 权限 | 1 |

### 1.4 环境与前置数据

- 本地：`npm run dev` → http://localhost:8080（`vite.config.js` 里 `server.port = 8080` 且 `strictPort: true`）。注意 **vite dev 不托管 functions**，`/api/*` 会回落成 SPA HTML —— 需要真实 API 时请用 `npm run preview` 或线上 https://pepmake.com。
- 语言：`src/config/locales.js:7` `DEFAULT_LOCALE = 'en'`，站点**仅英文**；`RETIRED_LOCALE_CODES = ['es','pt','fr','de']`（`:16`）只用于兼容旧链接。
- 首次访问必须处理两层遮罩：年龄门（localStorage `pepmake_age_verified`）与 Cookie 条（localStorage `pepmake_cookie_consent`）。自动化脚本未处理这两层时，所有点击都会被遮挡 —— 这是历史误判的主因。
- 主题：localStorage `pepmake_theme`（`src/App.jsx:146`/`:151`），取值 `light` | `dark`。
- 推荐码：URL 参数写入 localStorage `pepmake_ref`（`src/App.jsx:113`），无效则移除（`:115`）。

---

## 二、路由与全局框架（ROUTE）

**行为说明**
`src/App.jsx` 用 React Router 声明所有页面路由，未知路径渲染 `NotFound`（`*`，`App.jsx:79`）。站点只保留英文，旧语言前缀（`/es`、`/pt`、`/fr`、`/de`）由 `stripLocale()` 去掉前缀后按英文路径解析（`src/config/locales.js:24-29`）。三个别名路径 `/partner-signup`、`/partner/signup` 通过 `<Navigate replace>` 重定向到计算出的注册地址（`App.jsx:64-65`）。页面在 `Suspense` 内懒加载，切换路由时先显示 fallback。

### ROUTE-001 首页路由渲染 Hero 与证据区
- 优先级：P0
- 类型：功能
- 涉及代码：src/App.jsx:51；src/pages/Home.jsx:192
- 前置条件：已通过年龄门与 Cookie 条。
- 步骤：1) 打开 https://pepmake.com/ ；2) 观察首屏区块。
- 预期结果：HTTP 200；DOM 中存在 `section.hero`；页面 title 含 PEPMAKE；无 404 文案。
- 自动化建议：playwright 断言 `page.locator('section.hero').count() === 1` 且 `document.title` 匹配 /PEPMAKE/。

### ROUTE-002 产品列表路由与详情子路由复用同一页面
- 优先级：P0
- 类型：功能
- 涉及代码：src/App.jsx:53-54
- 前置条件：目录接口 `/api/products` 可用。
- 步骤：1) 访问 /products ；2) 访问 /products/bpc-157 。
- 预期结果：两者都渲染 Products 页面；第二次访问时商品详情视图被打开（`activeProduct` 非空），且 URL 保留 `/products/bpc-157`。
- 自动化建议：playwright 断言两个 URL 下都能看到商品详情容器（详情弹窗/抽屉根节点）且无白屏。

### ROUTE-003 未知路径落到 404 页面
- 优先级：P0
- 类型：异常
- 涉及代码：src/App.jsx:79；src/pages/NotFound.jsx:10-37
- 前置条件：无。
- 步骤：1) 访问 /this-page-does-not-exist-12345 。
- 预期结果：渲染 404 页；h1 文本为 `Page not found`；含 `PEPMAKE · 404` eyebrow；`meta[name=robots]` 为 `noindex, follow`；提供返回首页与 /products、/quality、/blog、/faq 四组链接。
- 自动化建议：curl 断言 HTTP 404 由边缘中间件返回；浏览器内断言 h1 与 robots meta。

### ROUTE-004 旧语言前缀重定向到英文路径
- 优先级：P1
- 类型：兼容性
- 涉及代码：src/config/locales.js:16-29
- 前置条件：无。
- 步骤：1) 访问 /es/products ；2) 访问 /pt/faq 。
- 预期结果：分别落到英文的 /products 与 /faq（URL 无语言前缀）；页面正常渲染而非 404。
- 自动化建议：curl -I 断言 301/302 Location 为去掉前缀的路径（待确认中间件是否 301）；浏览器内断言最终 URL 与页面标题。

### ROUTE-005 partner 注册别名路径重定向
- 优先级：P1
- 类型：功能
- 涉及代码：src/App.jsx:64-65
- 前置条件：无。
- 步骤：1) 访问 /partner-signup ；2) 访问 /partner/signup 。
- 预期结果：都 `replace` 跳转到 `signupDestination`（注册页 URL），地址栏不停留在别名路径。
- 自动化建议：playwright 断言 `page.url()` 不等于别名路径且出现注册表单。

### ROUTE-006 懒加载路由切换不产生白屏
- 优先级：P2
- 类型：性能
- 涉及代码：src/App.jsx:49-81（Suspense + lazy）；src/pages/*.jsx 均为默认导出
- 前置条件：节流到 Slow 3G。
- 步骤：1) 打开首页并等待完成；2) 点击导航进入 /about 。
- 预期结果：切页期间显示 Suspense fallback，不出现整页空白；最终 About 页渲染完成。
- 自动化建议：playwright 监听 `pageerror` 为空，并在导航后等待 h1 出现（超时 15s）。

### ROUTE-007 深链直接打开非首页路由
- 优先级：P1
- 类型：功能
- 涉及代码：src/App.jsx:76-77；functions/_middleware.js（prerender 路由，若有）
- 前置条件：清空 localStorage（模拟新访客）。
- 步骤：1) 直接用新标签打开 /about ；2) 直接用新标签打开 /category/glp-1-research 。
- 预期结果：两页都直接渲染对应内容（不先跳首页再跳回）；年龄门浮层可出现但其下内容已就位。
- 自动化建议：每次 `browser.newContext()` 隔离存储后访问，断言 h1 文本正确。

---

## 三、顶部导航（NAV）

**行为说明**
`Header` 渲染 Logo、主导航（Products、Customization、COAs、Resources 下拉、About Us）、右侧 Contact、搜索按钮、主题按钮、购物车按钮与移动端菜单按钮。导航项用 `t('nav.*')` 取文案，当前路由通过 `stripLocale(navPath).startsWith(...)` 判定并加 `active` 类。搜索弹窗输入后请求 `/api/products?q=<query>`（`Header.jsx:37-38`），空查询请求 `/api/products`。移动端（`max-width: 960px`）隐藏下拉，改用抽屉。

### NAV-001 主导航顺序与文案
- 优先级：P0
- 类型：功能
- 涉及代码：src/components/Header.jsx:172-184；src/i18n/en.js 'nav.products'/'nav.customization'/'nav.coas'/'nav.about'
- 前置条件：桌面视口 1440×900。
- 步骤：1) 打开首页；2) 读取 `.nav-menu > a` 与 `details > summary` 文本。
- 预期结果：依次为 `Products`、`Customization`、`COAs`、`Resources ▾`、`About Us`；Resources 内为 `Research Library`、`Customer Feedback`、`FAQ`。
- 自动化建议：playwright `allTextContents()` 后与数组严格比较。

### NAV-002 当前页导航项高亮
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/Header.jsx:19-26、172-184
- 前置条件：桌面视口。
- 步骤：1) 访问 /about ；2) 访问 /products ；3) 访问 /faq 。
- 预期结果：对应链接获得 `active` 类；第 3 步中 `Resources` 的 `summary` 也带 `active`（`isFaq` 命中，Header.jsx:176）。
- 自动化建议：断言 `a.nav-link.active` 文本等于当前页名。

### NAV-003 Resources 下拉展开与点击外部关闭
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/Header.jsx:176-180、:60-103（pointerdown/keydown 监听）
- 前置条件：桌面视口。
- 步骤：1) 点击 Resources summary；2) 点击页面空白处；3) 再次打开后按 Esc。
- 预期结果：第 1 步下拉展开并显示三项；第 2 步关闭；第 3 步也关闭。
- 自动化建议：断言 `details[open]` 属性变化。

### NAV-004 搜索弹窗请求与结果渲染
- 优先级：P0
- 类型：功能
- 涉及代码：src/components/Header.jsx:29-52、:37-38、:291
- 前置条件：/api/products 正常返回（用 preview 或线上环境）。
- 步骤：1) 点击搜索按钮；2) 输入 `bpc`；3) 等待 1s。
- 预期结果：发出 GET `/api/products?q=bpc`；结果列表渲染商品项；input placeholder 为 `Search by CAS #, peptide name or sequence (e.g. 137525-51-0, BPC-157)...`（`en.js:632`）。
- 自动化建议：playwright `page.waitForRequest(r => r.url().includes('/api/products?q=bpc'))`，再断言结果项数量 > 0。

### NAV-005 搜索空查询与无结果
- 优先级：P1
- 类型：边界
- 涉及代码：src/components/Header.jsx:34-38
- 前置条件：同上。
- 步骤：1) 打开搜索弹窗保持空输入；2) 输入 `zzzzzz-not-a-peptide`。
- 预期结果：空输入请求 `/api/products`（无 q 参数）；无结果时不保留上一次的结果残留，列表为空。
- 自动化建议：断言第二次请求 URL 不含 `q=`；断言结果容器子节点数为 0。

### NAV-006 主题切换并持久化
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/Header.jsx:116-135；src/App.jsx:146-151
- 前置条件：首次访问，localStorage 无 `pepmake_theme`。
- 步骤：1) 点击主题按钮；2) 刷新页面。
- 预期结果：首次加载用 `light`（App.jsx:146 默认）；点击后 `<html>`/`body` 切到 dark 并写入 `pepmake_theme=dark`；刷新后仍为 dark。
- 自动化建议：`localStorage.getItem('pepmake_theme')` 断言 + 断言 body class/属性。

### NAV-007 移动端菜单按钮与抽屉
- 优先级：P0
- 类型：兼容性
- 涉及代码：src/components/Header.jsx:226（aria-label `common.menu`）、:160-189（抽屉）
- 前置条件：视口 390×844。
- 步骤：1) 打开首页；2) 点击菜单按钮；3) 点击遮罩。
- 预期结果：按钮 aria-label 为 `Menu`；点击后 `nav.nav-menu.active` 出现并可见；点击遮罩后 `active` 移除。
- 自动化建议：断言 class 变化与 `visibility` 计算值。

---

## 四、年龄 / 研究用途门（AGE）

**行为说明**
`AgeGate` 在首帧**同步**读取 localStorage（`AgeGate.jsx:15-18`），无标记即展示模态浮层，因此不会先闪内容。展示时锁滚动（`body.style.overflow='hidden'`，`:30`）并把焦点移入面板、Tab 循环限制在面板内（`:47-60`），最多重试 6 帧抢焦点（`:44`）。确认后写入 `pepmake_age_verified=1`（`:79`）并关闭；选择 under-21 分支进入拒绝路径。

### AGE-001 新访客首帧即出现年龄门
- 优先级：P0
- 类型：功能
- 涉及代码：src/components/AgeGate.jsx:15-18
- 前置条件：清空 localStorage。
- 步骤：1) 强制刷新首页；2) 在首屏截图前观察。
- 预期结果：年龄门面板在内容之上出现，无内容闪出；`document.body.style.overflow === 'hidden'`。
- 自动化建议：`page.addInitScript(() => localStorage.clear())` 后加载，断言浮层节点存在且 body overflow 为 hidden。

### AGE-002 确认 21+ 后写入标记并放行
- 优先级：P0
- 类型：功能
- 涉及代码：src/components/AgeGate.jsx:79
- 前置条件：年龄门展示中。
- 步骤：1) 点击 `I am 21 or older — Enter`；2) 重新加载页面。
- 预期结果：浮层消失、body 滚动恢复；localStorage 中 `pepmake_age_verified === '1'`；刷新后不再出现年龄门。
- 自动化建议：点击后断言 `localStorage.getItem('pepmake_age_verified')`，再 reload 断言浮层 count === 0。

### AGE-003 选择 under-21 分支
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/AgeGate.jsx:19（under21 state）
- 前置条件：年龄门展示中。
- 步骤：1) 点击 `I am under 21`。
- 预期结果：进入拒绝态（显示拒绝说明），不写入 `pepmake_age_verified`，不放开站点内容。文案以 en.js 为准（待确认具体 key 名）。
- 自动化建议：点击后断言 localStorage 无标记且内容区仍被遮挡。

### AGE-004 年龄门焦点陷阱
- 优先级：P2
- 类型：兼容性
- 涉及代码：src/components/AgeGate.jsx:31-60
- 前置条件：年龄门展示中。
- 步骤：1) 连续按 Tab 6 次；2) 按 Shift+Tab 6 次。
- 预期结果：焦点始终在面板内的可聚焦元素间循环，不逃到背后页面。
- 自动化建议：playwright 记录 `document.activeElement`，断言其 `closest('.age-gate-panel')` 非空（类名待确认）。

### AGE-005 localStorage 被禁用时不崩溃
- 优先级：P2
- 类型：异常
- 涉及代码：src/components/AgeGate.jsx:16-17、:79
- 前置条件：注入脚本使 `localStorage.getItem/setItem` 抛错。
- 步骤：1) 加载首页；2) 点击确认。
- 预期结果：catch 生效（`:17` 返回 'show'），页面不白屏；点击后无未捕获异常。
- 自动化建议：`page.addInitScript` 覆盖 Storage 方法抛错，断言 `pageerror` 为空。

### AGE-006 预渲染快照中年龄门不阻塞首屏文本
- 优先级：P2
- 类型：SEO
- 涉及代码：src/components/AgeGate.jsx:69 附近的 prerender 守卫
- 前置条件：使用 curl 抓取线上 HTML（无 JS）。
- 步骤：1) `curl -s https://pepmake.com/ `；2) 检索 h1/正文关键词。
- 预期结果：服务端返回的 HTML 含真实页面文本（预渲染快照），年龄门仅作为客户端浮层，不影响爬虫抓取。
- 自动化建议：curl + grep 断言包含首页 h1 文案。

---

## 五、Cookie 同意（COOKIE）

**行为说明**
`CookieConsent` 读 `pepmake_cookie_consent`（`CookieConsent.jsx:27`、`:32`、`:43`）。无记录时延迟 900ms 后显示（`:21-24`）；记录超过 365 天则删除并重新询问（`:31-34`）；默认偏好 `{necessary:true, analytics:false, marketing:false}`（`:18`）。只有 marketing 为 true 时才注入 Google Ads（`loadGoogleTag()`，`:38`/`:53`/`:64`）。写入对象含 `necessary/analytics/marketing/timestamp/version:1`。`suspended` 为 true 时不渲染（`:67`）。

### COOKIE-001 首次访问显示同意条
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/CookieConsent.jsx:21-24、:67-75
- 前置条件：localStorage 无 `pepmake_cookie_consent`。
- 步骤：1) 加载首页并等待 1.2s。
- 预期结果：出现 `role=dialog` 的 `.cookie-bar`；`aria-label='Cookie consent'`；文本为 en.js `cookie.text` 开头 `We use cookies to enhance your browsing experience...`（en.js:212），并含指向 /privacy 的链接。
- 自动化建议：断言 `.cookie-bar` 可见且 `textContent` 包含 'We use cookies'。

### COOKIE-002 接受全部写入四项偏好
- 优先级：P0
- 类型：数据一致性
- 涉及代码：src/components/CookieConsent.jsx:50-54
- 前置条件：同意条可见。
- 步骤：1) 点击 Accept；2) 读取 localStorage。
- 预期结果：条消失；`pepmake_cookie_consent` 解析后 `necessary===true && analytics===true && marketing===true`，`version===1`，`timestamp` 为毫秒整数。
- 自动化建议：`JSON.parse(localStorage.getItem('pepmake_cookie_consent'))` 后逐字段断言。

### COOKIE-003 仅必要 Cookie 时不加载广告标签
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/CookieConsent.jsx:56-59
- 前置条件：同意条可见，拦截外网请求。
- 步骤：1) 点击 Necessary only；2) 检查网络面板中是否出现 Google Ads 域请求。
- 预期结果：`analytics===false && marketing===false`；无 googletagmanager/googleads 请求。
- 自动化建议：`page.on('request')` 收集 URL，断言不匹配 /googletagmanager|googlead/。

### COOKIE-004 365 天后重新询问
- 优先级：P2
- 类型：边界
- 涉及代码：src/components/CookieConsent.jsx:31-34
- 前置条件：预置 `pepmake_cookie_consent`，`timestamp = Date.now() - 366*24*3600*1000`。
- 步骤：1) 加载页面并等待 1.2s。
- 预期结果：旧记录被移除并重新弹出同意条。
- 自动化建议：addInitScript 预置过期记录，断言条可见。

### COOKIE-005 有效期内不重复弹出
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/CookieConsent.jsx:26-40
- 前置条件：预置 `{necessary:true,analytics:true,marketing:false,timestamp:Date.now(),version:1}`。
- 步骤：1) 加载页面等待 2s。
- 预期结果：不显示同意条；若 marketing 为 true 则已注入广告标签。
- 自动化建议：断言 `.cookie-bar` count === 0。

### COOKIE-006 偏好面板展开并保存自定义组合
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/CookieConsent.jsx:19（showDetails）、:61-65
- 前置条件：同意条可见。
- 步骤：1) 点击 Preferences；2) 只勾选 analytics；3) 保存。
- 预期结果：展开时容器 class 含 `cookie-bar-expanded`；保存后 localStorage 中 `analytics===true`、`marketing===false`。
- 自动化建议：断言 class 与 localStorage 字段。

### COOKIE-007 suspended 时不渲染同意条
- 优先级：P2
- 类型：权限
- 涉及代码：src/components/CookieConsent.jsx:15、:67
- 前置条件：父级传入 `suspended=true`（如后台/结账强制路径，具体调用点在 App.jsx，待确认）。
- 步骤：1) 渲染该状态下页面。
- 预期结果：`.cookie-bar` 不出现。
- 自动化建议：组件级测试（vitest + testing-library）传 suspended 断言返回 null。

## 六、首页（HOME）

**行为说明**
`Home` 自上而下为：`section.hero`（`Home.jsx:192`）、`#assurance` 批次证书区（`:271`，含最新 COA 卡片与 `home-batch-preview` 轮播 `:299`）、`#hot-peptides` 热门列表（`:321`）、`home-inquiry` 咨询 CTA（`:438`）、`home-feedback` 客户反馈区（`:453`）。COA 轮播优先读 `/api/coa-manifest` 中 lab 为 Janoshik 且 source 非 pdf 的前若干条，失败或为空时退回内置的 15 张 `/r2/coa/webp/*.webp`；单张加载失败会被记入 `failedBatches` 并替换为占位图。证书卡片链接到 `/quality?report=<id>#batch-certificates`。

### HOME-001 Hero 主标题与 CTA 链接
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Home.jsx:192-268
- 前置条件：已通过年龄门。
- 步骤：1) 打开首页；2) 读取 hero 内 h1 与按钮链接。
- 预期结果：h1 非空；三个 CTA 分别指向 `/products`、`/custom`、`/quality#batch-certificates`（Home.jsx:208-211）。
- 自动化建议：playwright 断言 `a[href=/products]` 等选择器存在，h1 文本非空。

### HOME-002 Hero 规格条的三个硬指标
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Home.jsx:213-224
- 前置条件：首页已加载。
- 步骤：1) 读取 `.hero-spec-bar` 文本。
- 预期结果：包含 `99.82% HPLC`、`10 vials / kit`、`<0.05 EU/mg` 三项；`.spec-dot` 恰好 2 个。
- 自动化建议：断言三段文本片段与 dot 数量。

### HOME-003 Hero 图片使用 picture/srcset 且 eager 加载
- 优先级：P1
- 类型：性能
- 涉及代码：src/pages/Home.jsx:230-256
- 前置条件：首页加载完成。
- 步骤：1) 检查 hero 图片元素属性。
- 预期结果：存在 picture 元素；img 带 fetchpriority 为 high、loading 为 eager、decoding 为 async；srcset 含多宽度。
- 自动化建议：断言属性值；Lighthouse 检查 LCP 元素为 hero 图。

### HOME-004 证据区渲染最新证书或占位
- 优先级：P0
- 类型：数据一致性
- 涉及代码：src/pages/Home.jsx:276-282、:108-119
- 前置条件：`/api/coa-manifest` 返回至少一条 lab 为 Janoshik 的记录。
- 步骤：1) 加载首页；2) 读取 `.home-certificate` 内容。
- 预期结果：显示 home.certAvailable 文案 + 证书名称 + View Janoshik report 链接；href 为 `/quality?report=<id>#batch-certificates`（id 经 encodeURIComponent）；接口失败时该区块不渲染。
- 自动化建议：mock 接口返回固定 id，断言 href 精确匹配。

### HOME-005 证据区两个按钮的目标
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Home.jsx:283-295
- 前置条件：首页已加载。
- 步骤：1) 读取 `.home-section-links` 内两个链接。
- 预期结果：主按钮指向 `/quality#batch-certificates`；次链接文本为 home.certProcess（See the production process，en.js:652），点击后不跳页而是滚动到同页 `#production-process`。
- 自动化建议：点击后断言 page.url() 未变，且 `#production-process` 的 top 接近 0。

### HOME-006 COA 轮播使用接口图片替换兜底
- 优先级：P1
- 类型：数据一致性
- 涉及代码：src/pages/Home.jsx:82-104
- 前置条件：`/api/coa-manifest` 返回若干 Janoshik 图片。
- 步骤：1) 加载首页；2) 读取轮播 img 的 src。
- 预期结果：img src 来自接口返回的 url（以 `/r2/coa/` 开头），数量不超过 15；接口失败时使用 `/r2/coa/webp/<SKU>.webp`。
- 自动化建议：拦截接口断言请求发生；断言首张 img src 匹配 `/r2/coa/`。

### HOME-007 轮播上一张/下一张与计数
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Home.jsx:299-320
- 前置条件：轮播有 N 张且 N 大于 1。
- 步骤：1) 点 `→`；2) 点 `←`；3) 从第 1 张点 `←`。
- 预期结果：计数从 `1 / N` 变为 `2 / N` 再回 `1 / N`；第 3 步回绕到 `N / N`。
- 自动化建议：断言 figcaption 内 aria-live 元素文本。

### HOME-008 单张 COA 图片加载失败降级
- 优先级：P2
- 类型：异常
- 涉及代码：src/pages/Home.jsx:84-91、:301-306
- 前置条件：拦截当前轮播图 URL 返回 404。
- 步骤：1) 加载首页并等待。
- 预期结果：该索引图片替换为 `/images/placeholder.svg`，页面不报错；切到其它索引仍正常。
- 自动化建议：`page.route` abort 该请求后断言 img src 含 placeholder.svg。

### HOME-009 咨询区 CTA 指向定制页
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Home.jsx:438-451
- 前置条件：首页已加载。
- 步骤：1) 定位 `.home-inquiry`；2) 读取链接。
- 预期结果：h2 使用 home.heroCta2 文案；链接指向 `/custom`。
- 自动化建议：断言 `.home-inquiry a` 的 href 为 /custom。

### HOME-010 首页反馈区展示精选反馈并可跳转
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Home.jsx:453-483；src/data/feedback.js
- 前置条件：首页已加载。
- 步骤：1) 统计 `.home-feedback-grid` 卡片数；2) 点击 more 链接。
- 预期结果：卡片数等于 featuredFeedback 长度（按 id 白名单过滤，Home.jsx:12）；more 链接指向 `/feedback`。
- 自动化建议：断言 article.home-feedback-card 数量与 footer 链接 href。

---

## 七、热门肽列表（HOT）

**行为说明**
`#hot-peptides` 区块（`Home.jsx:321`）按内置 hotProductsData（SKU/简称/标题/图片）渲染紧凑商品卡，卡片链接到 `/products/<slug>`；区块尾部有 View all 按钮指向 `/products`（`Home.jsx:430-433`）。卡片价格用 formatMoney 以 USD 展示，COA 徽标链接到 `/quality#batch-certificates`。

### HOT-001 热门区块标题与描述
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Home.jsx:321-329；en.js:60-61
- 前置条件：首页已加载。
- 步骤：1) 读取 `#hot-peptides` 内 h2 与 desc。
- 预期结果：h2 为 Top-Trending Research Peptides；desc 为 Batch-verified compounds in high demand by scientific research laboratories worldwide.。
- 自动化建议：文本严格比较。

### HOT-002 热门卡片数量与链接
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Home.jsx:340-410
- 前置条件：首页已加载。
- 步骤：1) 统计 `#hot-peptides .product-card`；2) 读取首张卡片链接。
- 预期结果：卡片数等于 hotProductsData 长度；href 形如 `/products/<slug>`，不是外链。
- 自动化建议：断言 href 匹配开头的 /products/。

### HOT-003 卡片价格与 COA 徽标
- 优先级：P1
- 类型：数据一致性
- 涉及代码：src/pages/Home.jsx:345、:405-408
- 前置条件：商品有可用规格与价格。
- 步骤：1) 读取卡片价格文本与徽标链接。
- 预期结果：价格形如 `$98.00`（USD，两位小数）；home.viewCoas 徽标 href 为 `/quality#batch-certificates`。
- 自动化建议：正则断言价格文本，精确断言徽标 href。

### HOT-004 View all 按钮
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Home.jsx:430-434
- 前置条件：首页已加载。
- 步骤：1) 点击 home.hotViewAll 按钮。
- 预期结果：跳转 `/products` 且渲染产品列表。
- 自动化建议：断言 URL 与 `.product-card` 数量大于 0。

### HOT-005 研究卡片跳转到文章
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Home.jsx 研究区；src/pages/Blog.jsx:15-90
- 前置条件：首页已加载。
- 步骤：1) 定位研究卡片；2) 点击。
- 预期结果：跳转 `/blog/<slug>`，slug 属于 Blog.jsx 定义的文章（如 retatrutide-triple-agonist-guide）。
- 自动化建议：断言 href 匹配 `/blog/` 前缀且 slug 在已知集合内。

## 八、产品列表（PLP）

**行为说明**
`Products` 由 URL 驱动：搜索词读 `q` 或 `search`（Products.jsx:42、:46），详情由 `:productId` 段或 `detail`/`product`/`id` 参数触发（:52）。列表初始渲染 12 条（visibleCount，:122），加载更多每次 +12（:149），筛选条件变化时重置为 12（:139）。分类导航 pill 指向 `/category/<slug>`（:590），分类元数据来自 src/data/categoryMeta（CATEGORY_SLUGS、categoryName）。列表 JSON-LD 最多输出前 200 条（:536），详情 Offer 的 priceValidUntil 为当天 +30 天（:282）。lab-supplies 分类不显示纯度徽标（isLabSupply，:58、:358、:641）。

### PLP-001 列表默认加载 12 条
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Products.jsx:122、:271
- 前置条件：目录商品数大于 12。
- 步骤：1) 打开 /products。
- 预期结果：`.product-card` 数量为 12；出现加载更多按钮（visibleCount 小于总数时，:717）。
- 自动化建议：断言卡片 count === 12 且按钮可见。

### PLP-002 加载更多每次追加 12 条
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Products.jsx:149
- 前置条件：商品总数不少于 25。
- 步骤：1) 打开 /products；2) 点击加载更多。
- 预期结果：卡片数变为 24；继续点击直到超过总数时按钮消失。
- 自动化建议：断言 24，并循环点击至按钮 count === 0。

### PLP-003 URL 参数 q 预填搜索框并过滤
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Products.jsx:42、:46、:126-136
- 前置条件：存在名称含 bpc 的商品。
- 步骤：1) 打开 /products?q=bpc。
- 预期结果：搜索框 value 为 bpc；列表仅剩匹配项（名称/简称/化学名，大小写不敏感）。
- 自动化建议：断言 input.value 且所有卡片标题含 BPC。

### PLP-004 search 参数与 q 等价
- 优先级：P1
- 类型：兼容性
- 涉及代码：src/pages/Products.jsx:42、:46
- 前置条件：同上。
- 步骤：1) 打开 /products?search=bpc。
- 预期结果：结果集与 /products?q=bpc 一致。
- 自动化建议：两次渲染的卡片 href 集合相等。

### PLP-005 搜索无结果时的空态
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Products.jsx:126-136、:717
- 前置条件：无。
- 步骤：1) 打开 /products?q=zzzz-no-such-peptide。
- 预期结果：卡片数 0；显示空结果提示；加载更多按钮不出现；页面无未捕获异常。
- 自动化建议：断言 card count === 0 且 pageerror 为空。

### PLP-006 分类页按 slug 过滤
- 优先级：P0
- 类型：功能
- 涉及代码：src/App.jsx:77；src/pages/CategoryPage.jsx；src/data/categoryMeta.js
- 前置条件：glp-1-research 分类有商品。
- 步骤：1) 打开 /category/glp-1-research。
- 预期结果：只渲染该分类商品；面包屑首项为首页、次项为 Products；h1 为 categoryName 结果。
- 自动化建议：断言所有卡片分类一致，且 h1 文本匹配。

### PLP-007 不存在的分类 slug
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/CategoryPage.jsx；src/data/categoryMeta.js
- 前置条件：无。
- 步骤：1) 打开 /category/not-a-real-category。
- 预期结果：给出空态或回退而非崩溃；无未捕获异常；仍可导航离开。
- 自动化建议：断言 pageerror 为空且存在回到 /products 的链接（具体文案待确认）。

### PLP-008 分类导航 pill 链接
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Products.jsx:587-592
- 前置条件：/products 已加载。
- 步骤：1) 统计 `nav.catalog-category-nav a`；2) 点击任一 pill。
- 预期结果：pill 数等于 CATEGORY_SLUGS 长度；href 为 `/category/<slug>`；点击后进入对应分类页。
- 自动化建议：断言 href 集合与 CATEGORY_SLUGS 对齐。

### PLP-009 深链 detail 参数打开详情
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Products.jsx:52
- 前置条件：存在 id 为 bpc-157 的商品。
- 步骤：1) 打开 /products?detail=bpc-157。
- 预期结果：详情视图打开，等价于 /products/bpc-157；列表被详情替换。
- 自动化建议：断言详情容器可见且标题含 BPC-157。

### PLP-010 商品不存在时的深链
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Products.jsx:52、:58
- 前置条件：该 id 不存在。
- 步骤：1) 打开 /products/definitely-not-a-product。
- 预期结果：不打开详情，回落列表；无白屏与未捕获异常。
- 自动化建议：断言 `.product-card` 数量大于 0 且详情不可见。

### PLP-011 筛选变化后分页重置
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/Products.jsx:139
- 前置条件：先点加载更多到 24 条。
- 步骤：1) 在搜索框输入 bpc（或切换分类）。
- 预期结果：visibleCount 重置为 12，卡片数不超过 12。
- 自动化建议：断言过滤后 card count 不大于 12。

### PLP-012 列表结构化数据上限 200 条
- 优先级：P2
- 类型：SEO
- 涉及代码：src/pages/Products.jsx:536
- 前置条件：商品数超过 200（或构造 mock）。
- 步骤：1) 抓取页面 JSON-LD 的 ItemList.itemListElement。
- 预期结果：长度不超过 200；每项含 position 与 url。
- 自动化建议：解析 script 标签后断言长度。

---

## 九、商品详情（PDP）

**行为说明**
详情视图与列表同页，由 activeProduct 驱动（Products.jsx:58）。规格（spec）决定价格与库存，stockStatus 为 out_of_stock 的规格不可下单；加购调用父级 addToCart 并弹 toast，购物车角标同步更新（Header.jsx:212）。详情图片可来自多源 productPhotoSources。详情同时输出 Product/Offer JSON-LD（:280-340）。

### PDP-001 详情展示名称、化学名与规格
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Products.jsx:300-420
- 前置条件：打开 /products/bpc-157。
- 步骤：1) 读取详情标题区；2) 读取规格选项。
- 预期结果：标题为商品名；化学名展示；规格选项数等于该商品 specs 长度。
- 自动化建议：断言标题文本与规格选项 count。

### PDP-002 切换规格更新价格
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Products.jsx activeSpec 逻辑
- 前置条件：商品有至少 2 个不同价格的规格。
- 步骤：1) 记录初始价格；2) 选择第二个规格。
- 预期结果：价格文本随规格变化，等于该规格 price 经 formatMoney 的结果。
- 自动化建议：断言价格文本变化且匹配期望数值。

### PDP-003 缺货规格不可加购
- 优先级：P1
- 类型：边界
- 涉及代码：src/lib/quoteCatalog.js isSaleableSpec；Products.jsx 规格渲染
- 前置条件：存在 stockStatus 为 out_of_stock 的规格。
- 步骤：1) 选择该规格；2) 点击加入购物车。
- 预期结果：按钮禁用或点击无效；购物车计数不增加。
- 自动化建议：断言按钮 disabled，或点击后读 `/api/cart` 条目数不变。

### PDP-004 加入购物车更新角标与 toast
- 优先级：P0
- 类型：功能
- 涉及代码：src/App.jsx addToCart/showToast；src/components/Header.jsx:212
- 前置条件：购物车为空。
- 步骤：1) 打开详情；2) 点击加入购物车。
- 预期结果：toast 出现；角标从 0 变 1；`/api/cart` 新增对应 SKU 条目。
- 自动化建议：断言角标文本为 1，并请求 /api/cart 校验条目。

### PDP-005 连续加购同一商品累加数量
- 优先级：P1
- 类型：数据一致性
- 涉及代码：src/App.jsx addToCart
- 前置条件：购物车已有该 SKU 一件。
- 步骤：1) 再次点击加入购物车。
- 预期结果：角标变 2；`/api/cart` 中该条目 quantity 为 2，不产生重复条目。
- 自动化建议：断言条目数与 quantity。

### PDP-006 关闭详情回到列表
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Products.jsx 返回/关闭逻辑
- 前置条件：从列表进入详情。
- 步骤：1) 点击关闭或返回。
- 预期结果：详情关闭，URL 回到 /products（或移除详情参数），列表可见。
- 自动化建议：断言 URL 与 `.product-card` 可见。

### PDP-007 深链后刷新保持详情
- 优先级：P1
- 类型：功能
- 涉及代码：src/App.jsx:54；src/pages/Products.jsx:52
- 前置条件：访问 /products/bpc-157。
- 步骤：1) 刷新页面。
- 预期结果：详情仍打开，标题不变，不回落列表。
- 自动化建议：reload 后断言标题。

### PDP-008 详情 JSON-LD 的价格与有效期
- 优先级：P2
- 类型：SEO
- 涉及代码：src/pages/Products.jsx:280-340
- 前置条件：打开任意详情。
- 步骤：1) 解析页面 JSON-LD。
- 预期结果：含 price、priceCurrency 为 USD、priceValidUntil 为当天 +30 天（:282）；seller 为 Organization PEPMAKE。
- 自动化建议：断言 priceValidUntil 与期望日期字符串一致。

### PDP-009 多图切换
- 优先级：P2
- 类型：功能
- 涉及代码：src/data/productDetails.js productPhotoSources；Products.jsx 图片区
- 前置条件：商品有至少 2 张图。
- 步骤：1) 点击第二张缩略图。
- 预期结果：主图 src 切换为第二张；srcset 随之更新；图片 naturalWidth 大于 0。
- 自动化建议：断言主图 src 变化且加载成功。

### PDP-010 详情返回后保留筛选
- 优先级：P2
- 类型：兼容性
- 涉及代码：src/pages/Products.jsx:42-52、:139
- 前置条件：从 /products?q=bpc 打开某商品详情。
- 步骤：1) 关闭详情。
- 预期结果：列表仍按 bpc 过滤（搜索框保留值），不是全量列表。
- 自动化建议：断言 input.value 仍为 bpc。

## 十、COA 证书页（COA）

**行为说明**
`Quality`（路由 /quality）以 content/coa-manifest.json 与 content/coa-lab-reports.json 为离线兜底，进入后请求 `/api/coa-manifest`（Quality.jsx:71），成功且非空则替换。初始选中项由 URL 参数 report 决定（:76-79），未命中则取首条。筛选维度为 categoryFilter（all / factory_coa / 各 lab）、labFilter 与 batchQuery（匹配 coaCode 等字段，:101-121）。证书在 iframe 中展示（:308-309，src 追加 #toolbar=0&navpanes=0）。锚点 #batch-certificates 是首页与导航多处的落点。

### COA-001 页面标题与锚点存在
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Quality.jsx:157、:164
- 前置条件：打开 /quality。
- 步骤：1) 读取 h1；2) 检查锚点元素。
- 预期结果：h1 为 Peptide COA Library & Batch Documentation（en.js:157）；section#batch-certificates 恰好 1 个。
- 自动化建议：断言 h1 文本与锚点 count。

### COA-002 接口成功时用接口数据渲染
- 优先级：P0
- 类型：数据一致性
- 涉及代码：src/pages/Quality.jsx:71-80
- 前置条件：mock `/api/coa-manifest` 返回 3 条记录。
- 步骤：1) 打开 /quality。
- 预期结果：列表条数为 3（接口数据），不被内置 manifest 覆盖。
- 自动化建议：page.route 返回固定 JSON，断言列表项 count === 3。

### COA-003 接口失败时退回内置 manifest
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Quality.jsx:50-66、:71-80
- 前置条件：mock 接口返回 500。
- 步骤：1) 打开 /quality。
- 预期结果：仍渲染记录（coa-manifest.json 与 coa-lab-reports.json 合并）；页面无未捕获异常。
- 自动化建议：断言列表项 count 大于 0 且 pageerror 为空。

### COA-004 report 参数深链选中指定报告
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Quality.jsx:76-79、:133、:308-309
- 前置条件：已知某条记录 id。
- 步骤：1) 打开 /quality?report=<id>#batch-certificates。
- 预期结果：该记录被选中；右侧 iframe 加载其 PDF，src 含该记录 url 且带 #toolbar=0&navpanes=0。
- 自动化建议：断言 iframe src 含记录 url 片段与 toolbar 后缀。

### COA-005 不存在的 report id 回落首条
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Quality.jsx:78-79
- 前置条件：id 不存在。
- 步骤：1) 打开 /quality?report=does-not-exist。
- 预期结果：不报错；选中第一条可用记录。
- 自动化建议：断言选中项等于列表首项。

### COA-006 批次搜索命中与清空
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Quality.jsx:101-121、:172-184
- 前置条件：存在可被 coaCode 命中的关键词。
- 步骤：1) 输入该关键词；2) 点击清除按钮。
- 预期结果：第 1 步列表收敛为匹配项；第 2 步恢复全量且输入框清空。
- 自动化建议：断言列表 count 变化与 input.value 为空。

### COA-007 搜索无匹配的空态
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Quality.jsx:101-121、:308
- 前置条件：无。
- 步骤：1) 输入 zzzz-not-a-coa。
- 预期结果：列表为空；activeCoa 为空时不渲染 iframe；页面不崩溃。
- 自动化建议：断言 iframe count === 0 且无 pageerror。

### COA-008 报告类型筛选 factory_coa
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Quality.jsx:93-105
- 前置条件：数据中同时存在厂检 COA 与第三方 lab 报告。
- 步骤：1) 选择 Factory COA 筛选项。
- 预期结果：只显示 reportType 为 factory_coa 或 lab 为空的记录。
- 自动化建议：断言剩余项的 lab 标签为空或 Factory。

### COA-009 按 lab 筛选
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Quality.jsx:104-105
- 前置条件：存在某 lab（如 Janoshik）报告。
- 步骤：1) 选择该 lab 筛选项。
- 预期结果：仅显示该 lab 的记录。
- 自动化建议：断言所有可见项 lab 文本一致。

### COA-010 分类筛选与搜索叠加
- 优先级：P2
- 类型：边界
- 涉及代码：src/pages/Quality.jsx:101-121
- 前置条件：存在多分类数据。
- 步骤：1) 选一个分类；2) 再输入一个搜索词。
- 预期结果：两个条件同时生效（取交集），不是互相覆盖。
- 自动化建议：构造互斥条件断言结果为空，相容条件断言非空。

### COA-011 缺失字段的兜底映射
- 优先级：P2
- 类型：数据一致性
- 涉及代码：src/pages/Quality.jsx:52-59
- 前置条件：mock 一条缺失 reportType 与 lab 的记录。
- 步骤：1) 加载页面。
- 预期结果：reportType 补为 factory_coa，lab 为 null，claimEvidence 为 true；渲染不报错。
- 自动化建议：断言该条在 Factory COA 筛选下出现。

---

## 十一、研究文章（BLOG）

**行为说明**
`/blog` 渲染文章列表，`/blog/:slug` 渲染正文（App.jsx:74-75）。文章内容内置于 src/pages/Blog.jsx 的 slug 数据中。列表点卡片进入详情，详情底部有返回列表与相关文章入口。文章页用 Helmet 设置 title、description 与 canonical，并输出 Article JSON-LD。

### BLOG-001 列表渲染全部文章卡片
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Blog.jsx 列表区
- 前置条件：打开 /blog。
- 步骤：1) 统计文章卡片。
- 预期结果：卡片数等于内文定义的文章条数；每卡片 href 为 `/blog/<slug>`。
- 自动化建议：断言 count 与 href 前缀。

### BLOG-002 点击卡片进入文章详情
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Blog.jsx 路由选择逻辑
- 前置条件：/blog 已加载。
- 步骤：1) 点击首个卡片。
- 预期结果：进入 `/blog/<slug>`；h1 与该文章标题一致；正文段落数大于 0。
- 自动化建议：断言 URL 与 h1 文本。

### BLOG-003 直接访问已知 slug
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Blog.jsx:15-90
- 前置条件：slug 存在于文章集合。
- 步骤：1) 打开 /blog/retatrutide-triple-agonist-guide。
- 预期结果：渲染该文章正文；h1 非空；无 404 提示。
- 自动化建议：断言 h1 文本与主内容区域存在。

### BLOG-004 未知 slug 的处理
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Blog.jsx slug 选择逻辑
- 前置条件：slug 不存在。
- 步骤：1) 打开 /blog/no-such-article。
- 预期结果：不白屏；显示回退内容或列表（具体行为待确认）；无未捕获异常。
- 自动化建议：断言 pageerror 为空且存在返回 /blog 的链接。

### BLOG-005 文章页 SEO 元信息
- 优先级：P1
- 类型：SEO
- 涉及代码：src/pages/Blog.jsx Helmet 区
- 前置条件：打开任意已知 slug。
- 步骤：1) 读取 document.title 与 canonical。
- 预期结果：title 含文章名与 PEPMAKE；canonical 为绝对 URL 且指向当前 slug。
- 自动化建议：断言 title 片段与 link[rel=canonical] 的 href。

### BLOG-006 文章页返回列表
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Blog.jsx 底部导航
- 前置条件：从列表进入详情。
- 步骤：1) 点击返回列表链接。
- 预期结果：回到 `/blog` 并显示列表。
- 自动化建议：断言 URL 与卡片可见。

---

## 十二、信息页（INFO）

**行为说明**
信息页为静态文案页：/about（YiTai 公司页，含 hero 大图、事实卡、能力区、工厂图库、视频区与联系 CTA）、/shipping（四个区域的时效表）、/after-sales（7 行处理规则，含纯度条款）、/terms、/privacy。除 /about 外均为单列 prose 布局，无数据请求；/about 图片来自 R2 的 /r2/about/*.webp 并支持 srcset。

### INFO-001 About 页公司法定名称
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/About.jsx 首屏；en.js about.h1
- 前置条件：打开 /about。
- 步骤：1) 读取 h1。
- 预期结果：h1 恰为 YiTai Global Technology Co., Ltd.（en.js about.h1）。
- 自动化建议：严格文本断言。

### INFO-002 About 页事实卡的四个字段
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/About.jsx 事实区；en.js about.fact_*
- 前置条件：/about 已加载。
- 步骤：1) 统计事实卡；2) 读取各项文本。
- 预期结果：四张卡分别为 LEGAL ENTITY、BRAND、BASED IN、OPERATING MODEL；内容含 YiTai Global Technology Co., Ltd.、PEPMAKE (pepmake.com)、Bao an District Shenzhen、Direct supply。
- 自动化建议：断言卡片 count === 4 与四段文本片段。

### INFO-003 About 页图库与释放区图片加载成功
- 优先级：P1
- 类型：性能
- 涉及代码：src/pages/About.jsx HERO_IMAGES/GALLERY_IMAGES/RELEASE_IMAGES
- 前置条件：/about 已加载完成。
- 步骤：1) 检查所有 img 元素。
- 预期结果：首屏 1 张、图库 4 张、释放区 3 张全部 naturalWidth 大于 0；无 404 图片请求。
- 自动化建议：监听 response 状态码，断言无 4xx 图片请求。

### INFO-004 About 页视频卡跳转外链
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/About.jsx 视频区；src/config/contactConfig.js factoryVideos
- 前置条件：/about 已加载。
- 步骤：1) 统计视频卡；2) 读取 href。
- 预期结果：卡片数等于 CONTACT_CONFIG.factoryVideos 长度；href 为 YouTube 链接，带 target 为 _blank 与 rel 含 noopener。
- 自动化建议：断言 href 含 youtube.com 或 youtu.be。

### INFO-005 Shipping 页四个区域时效
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Shipping.jsx；en.js shipping.*
- 前置条件：打开 /shipping。
- 步骤：1) 读取时效表。
- 预期结果：出现四个区域（美国、欧洲、亚太、其他）及其 ETA 区间；无空白单元格。
- 自动化建议：断言表格行数与关键区域名文本。

### INFO-006 After-sales 页规则条数
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/AfterSales.jsx；en.js aftersales.*
- 前置条件：打开 /after-sales。
- 步骤：1) 统计规则行。
- 预期结果：规则行数为 7；包含纯度条款（aftersales.rowPurityRule）文本。
- 自动化建议：断言行 count 与关键词。

### INFO-007 Terms 与 Privacy 可访问
- 优先级：P1
- 类型：功能
- 涉及代码：src/App.jsx:70-71；src/pages/Terms.jsx；src/pages/Privacy.jsx
- 前置条件：无。
- 步骤：1) 打开 /terms；2) 打开 /privacy。
- 预期结果：两页均渲染 h1 与正文段落；无 console error；HTTP 200。
- 自动化建议：断言 h1 非空且 pageerror 为空。

---

## 十三、FAQ（FAQ）

**行为说明**
`/faq` 渲染 6 组问答（basics、quality、first-order、shipping、payment、custom），id 连续编号；每条为 details/summary 手风琴，默认收起。支持按问题文本搜索并高亮匹配，分组锚点可深链。

### FAQ-001 全部问答渲染且 id 连续
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Faq.jsx；en.js faq.*
- 前置条件：打开 /faq。
- 步骤：1) 统计问答条目；2) 检查 id 序号。
- 预期结果：条目数等于文案定义的条数；id 从 1 连续递增无缺号。
- 自动化建议：读取每条 id 断言集合连续。

### FAQ-002 六个分组标题齐备
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Faq.jsx 分组区
- 前置条件：/faq 已加载。
- 步骤：1) 读取分组标题。
- 预期结果：出现六个分组标题且顺序稳定。
- 自动化建议：断言分组标题文本数组。

### FAQ-003 展开/收起单条问答
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Faq.jsx details/summary
- 前置条件：/faq 已加载，条目默认收起。
- 步骤：1) 点击某条 summary；2) 再次点击。
- 预期结果：第 1 步该条展开显示答案；第 2 步收起；其它条目状态不受影响。
- 自动化建议：断言 details[open] 属性切换。

### FAQ-004 搜索过滤问答
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Faq.jsx 搜索逻辑
- 前置条件：/faq 已加载。
- 步骤：1) 在搜索框输入 ship；2) 清空。
- 预期结果：第 1 步仅保留问题或答案含 ship 的条目（大小写不敏感）；第 2 步恢复全部。
- 自动化建议：断言条目数变化。

### FAQ-005 搜索无匹配的空态
- 优先级：P2
- 类型：异常
- 涉及代码：src/pages/Faq.jsx 搜索逻辑
- 前置条件：无。
- 步骤：1) 输入 zzzz-nothing。
- 预期结果：条目数为 0，出现空态提示；页面无异常。
- 自动化建议：断言条目 count === 0 且无 pageerror。

### FAQ-006 分组锚点深链滚动
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Faq.jsx 分组锚点
- 前置条件：已知分组锚点 id。
- 步骤：1) 打开 /faq#shipping。
- 预期结果：页面滚动到 shipping 分组，该分组标题在视口内。
- 自动化建议：断言目标元素 top 接近 0。

---

## 十四、联系与反馈表单（FORM）

**行为说明**
`/contact` 有两个 tab（一般咨询与批量/合作咨询），提交前做字段校验，错误写入 fieldErrors 并逐项显示；底部区域合作方列表来自 `/api/regional-partners`，失败时静默降级为内置数据。`/feedback` 为评价提交表单，提交内容按 FEEDBACK 常量过滤（base 加各字段 quote/body），未通过的一律丢弃，不进入展示数据。

### FORM-001 联系页两个 tab 切换
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Contact.jsx tab 状态
- 前置条件：打开 /contact。
- 步骤：1) 记录默认 tab；2) 点击另一个 tab。
- 预期结果：默认展示第一个 tab 的表单；切换后表单字段集合随之改变，不残留上一 tab 的错误提示。
- 自动化建议：断言 tab 选中态与字段 count 变化。

### FORM-002 空表单提交显示字段级错误
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Contact.jsx fieldErrors
- 前置条件：联系页已加载。
- 步骤：1) 不填任何字段直接提交。
- 预期结果：不发出网络请求；必填字段逐个显示错误文案；焦点回到第一个错误字段。
- 自动化建议：断言 fieldErrors 对应节点可见，且无 POST /api/contact 请求。

### FORM-003 邮箱格式校验
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/Contact.jsx 校验逻辑
- 前置条件：其余必填字段已填妥。
- 步骤：1) 邮箱填 abc@ ；2) 提交。
- 预期结果：提示邮箱格式错误，不提交。
- 自动化建议：断言错误文案与无请求。

### FORM-004 合法表单提交成功态
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Contact.jsx 提交处理；functions/api/contact.js
- 前置条件：mock `/api/contact` 返回 200。
- 步骤：1) 填写全部必填项；2) 提交。
- 预期结果：发出一次 POST；成功后显示成功提示；表单清空或按钮进入禁用态；无重复提交。
- 自动化建议：断言请求次数 === 1 与成功提示可见。

### FORM-005 提交失败时的错误提示
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Contact.jsx 错误处理
- 前置条件：mock `/api/contact` 返回 500。
- 步骤：1) 填写并提交。
- 预期结果：显示失败提示；已填内容保留可重试；不显示成功态。
- 自动化建议：断言错误提示与输入值仍在。

### FORM-006 合作方列表接口降级
- 优先级：P2
- 类型：异常
- 涉及代码：src/pages/Contact.jsx；functions/api/regional-partners.js
- 前置条件：mock `/api/regional-partners` 失败。
- 步骤：1) 打开 /contact。
- 预期结果：合作方区域不报错，退回内置列表或隐藏；页面其余部分可用。
- 自动化建议：断言 pageerror 为空且主表单可见。

### FORM-007 反馈表单禁止脚本注入内容
- 优先级：P1
- 类型：安全
- 涉及代码：src/pages/Feedback.jsx FEEDBACK 过滤
- 前置条件：反馈页已加载。
- 步骤：1) 在内容字段输入 img src=x onerror=alert(1) 一类字符串；2) 提交成功后查看该反馈是否展示。
- 预期结果：危险字符被过滤或转义，页面不执行脚本；未通过白名单的字段不进入展示数据。
- 自动化建议：注册 dialog 监听，断言未被触发。

### FORM-008 反馈提交成功后的展示
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/Feedback.jsx 提交处理
- 前置条件：mock 提交接口 200。
- 步骤：1) 填写必填项；2) 提交。
- 预期结果：显示成功提示；表单重置；未通过过滤的字段不出现在任何回显处。
- 自动化建议：断言成功提示与表单被清空。

---

## 十五、合作伙伴与注册（PARTNER）

**行为说明**
`/partner` 为合作计划落地页，含权益说明与申请入口；`/signup` 为账号注册页，提交前校验邮箱与密码，成功后写入会话并跳转。两页均输出独立 title/description。

### PARTNER-001 合作页内容与申请入口
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Partner.jsx
- 前置条件：打开 /partner。
- 步骤：1) 读取 h1 与 CTA。
- 预期结果：h1 非空；存在至少一个指向申请入口（/contact 或表单锚点）的 CTA。
- 自动化建议：断言 h1 与 CTA href。

### PARTNER-002 注册页空提交校验
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Signup.jsx 校验
- 前置条件：打开 /signup。
- 步骤：1) 直接提交空表单。
- 预期结果：逐字段显示必填提示；不发出注册请求。
- 自动化建议：断言错误节点与无网络请求。

### PARTNER-003 注册密码强度与一致性
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/Signup.jsx 校验
- 前置条件：邮箱已填。
- 步骤：1) 两次密码不一致；2) 提交。
- 预期结果：提示两次密码不一致，不提交。
- 自动化建议：断言错误文案与无请求。

### PARTNER-004 注册成功跳转
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Signup.jsx；functions/api/auth/*
- 前置条件：mock 注册接口返回 200 与用户信息。
- 步骤：1) 填写合法数据；2) 提交。
- 预期结果：请求成功后跳转到登录后首页或指定页；头部显示已登录态；无重复请求。
- 自动化建议：断言 URL 变化与请求次数。

### PARTNER-005 已注册邮箱的回显
- 优先级：P1
- 类型：异常
- 涉及代码：src/pages/Signup.jsx 错误映射
- 前置条件：mock 接口返回 409（邮箱已存在）。
- 步骤：1) 提交。
- 预期结果：显示邮箱已注册的提示；页面不跳转；已填数据保留。
- 自动化建议：断言提示文本与 URL 未变。

---

## 十六、404 与异常兜底（NF）

**行为说明**
未匹配路由由 `*` 兜底到 NotFound（App.jsx:78）。该页 title 为 `Page not found | PEPMAKE`，robots 为 noindex follow，并提供回到首页与产品页的入口；服务端渲染的 404 页面同样携带该 meta。

### NF-001 未知路径渲染 404 页
- 优先级：P0
- 类型：功能
- 涉及代码：src/App.jsx:78；src/pages/NotFound.jsx
- 前置条件：无。
- 步骤：1) 打开 /this-path-does-not-exist。
- 预期结果：渲染 404 页；显示返回首页链接；不出现应用崩溃或空白页。
- 自动化建议：断言 h1 文本与返回链接存在。

### NF-002 404 页的 robots 指令
- 优先级：P1
- 类型：SEO
- 涉及代码：src/pages/NotFound.jsx Helmet
- 前置条件：404 页已渲染。
- 步骤：1) 读取 meta robots。
- 预期结果：content 为 noindex follow。
- 自动化建议：断言 meta 属性值。

### NF-003 深层未知路径同样走 404
- 优先级：P2
- 类型：边界
- 涉及代码：src/App.jsx:78
- 前置条件：无。
- 步骤：1) 打开 /products/unknown/deeper/path。
- 预期结果：仍渲染 404 页，不落入产品详情分支。
- 自动化建议：断言 404 页标识与无详情容器。

### NF-004 404 页返回首页
- 优先级：P2
- 类型：功能
- 涉及代码：src/pages/NotFound.jsx
- 前置条件：404 页已渲染。
- 步骤：1) 点击返回首页。
- 预期结果：进入 `/` 并正常渲染首页。
- 自动化建议：断言 URL === / 与 hero 可见。

---

## 十七、响应式与可访问性（RWD）

**行为说明**
断点以 960px 为界：更宽时顶部横向导航，更窄时切换为移动抽屉（.header .nav-menu.active 通过 transform/visibility/right 展开）。首屏 hero 在 390、790、1394 三档宽度下都不出现横向溢出。抽屉打开时页面滚动锁定，关闭后恢复。

### RWD-001 三档宽度无横向溢出
- 优先级：P0
- 类型：边界
- 涉及代码：src/index.css；各页布局容器
- 前置条件：分别以 390x844、790x900、1394x900 打开首页与一个列表页。
- 步骤：1) 读取 document.documentElement.scrollWidth 与 innerWidth。
- 预期结果：三档下 scrollWidth 均不超过 innerWidth（允许 1px 误差）。
- 自动化建议：三档视口各断言一次，失败时输出溢出元素定位。

### RWD-002 960px 断点切换导航形态
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/Header.jsx:426 @media (max-width: 960px)
- 前置条件：同一页面。
- 步骤：1) 以 1394px 宽打开，记录水平导航可见；2) 收窄到 790px。
- 预期结果：宽屏显示水平导航与 Resources/About Us；窄屏隐藏水平导航，出现菜单按钮。
- 自动化建议：断言导航容器在两种宽度下的可见性相反。

### RWD-003 移动抽屉开合与滚动锁定
- 优先级：P1
- 类型：功能
- 涉及代码：src/components/Header.jsx 抽屉逻辑；src/index.css 移动修复
- 前置条件：790px 宽。
- 步骤：1) 点菜单按钮；2) 点某个链接；3) 再开关一次。
- 预期结果：打开时抽屉完整可见（不被裁剪、不被内容遮挡）；点击链接后抽屉关闭并跳转；关闭后可正常滚动页面。
- 自动化建议：断言 .nav-menu.active 存在与 body overflow 状态。

### RWD-004 产品详情与 COA 在窄屏的可用性
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/ProductDetail.jsx；src/pages/Quality.jsx 响应式样式
- 前置条件：390px 宽。
- 步骤：1) 打开一个产品详情；2) 打开 COA 页。
- 预期结果：规格表纵向堆叠不截断；COA 表格可横向滚动且首列仍可辨识；购买按钮在视口内可达。
- 自动化建议：截图对比 + 断言按钮可点击（未被遮挡）。

### RWD-005 图片替代文本齐备
- 优先级：P2
- 类型：可访问性
- 涉及代码：src/pages/About.jsx 图片数组；src/components 中图片组件
- 前置条件：打开 /about 与首页。
- 步骤：1) 收集所有 img。
- 预期结果：每张内容图片的 alt 非空且不是文件名；纯装饰图片 alt 为空字符串。
- 自动化建议：断言 alt 属性存在性与非空规则。

### RWD-006 键盘可访问的开合控件
- 优先级：P2
- 类型：可访问性
- 涉及代码：src/components/Header.jsx details/summary；src/pages/Faq.jsx
- 前置条件：宽屏打开首页与 /faq。
- 步骤：1) 用 Tab 聚焦 Resources；2) 按 Enter 展开；3) 在 FAQ 上同样操作。
- 预期结果：焦点可见；Enter/Space 可展开收起；Esc 或再次 Enter 可关闭。
- 自动化建议：模拟键盘事件并断言展开态。

### RWD-007 图片懒加载不导致布局跳动
- 优先级：P2
- 类型：性能
- 涉及代码：产品卡片与图库图片
- 前置条件：慢速网络模拟。
- 步骤：1) 滚动列表；2) 记录 CLS。
- 预期结果：图片容器有固定宽高比，滚动过程中 CLS 小于 0.1。
- 自动化建议：断言 layout-shift 累计值阈值。

---

## 十八、SEO 与结构化数据（SEO）

**行为说明**
每页由 Helmet 输出 title、description 与 canonical，canonical 由 localePath 生成绝对地址。Organization 结构化数据只在 App.jsx 输出一次（#organization），About 页不再重复。产品详情与文章页各自输出 Product / Article JSON-LD。404 页输出 noindex。

### SEO-001 首页 title 与 canonical
- 优先级：P0
- 类型：SEO
- 涉及代码：src/pages/Home.jsx Helmet；src/config/locales.js
- 前置条件：打开 /。
- 步骤：1) 读取 title、meta description、canonical。
- 预期结果：三者均非空；canonical 为 https 绝对地址并指向 /；description 长度在 50-200 字符之间。
- 自动化建议：断言 meta 存在与 canonical 前缀。

### SEO-002 Organization 只输出一次
- 优先级：P1
- 类型：SEO
- 涉及代码：src/App.jsx #organization；src/pages/About.jsx 文件头注释
- 前置条件：打开 /about。
- 步骤：1) 统计 JSON-LD 中 @type 为 Organization 的节点。
- 预期结果：数量恰为 1；该节点含 legalName 与 address。
- 自动化建议：解析所有 script[type=application/ld+json] 并计数。

### SEO-003 产品详情 Product 结构化数据
- 优先级：P1
- 类型：SEO
- 涉及代码：src/pages/ProductDetail.jsx JSON-LD
- 前置条件：打开任一产品详情。
- 步骤：1) 读取 JSON-LD。
- 预期结果：@type 为 Product；name 与页面 h1 一致；offers 含 price 与 priceCurrency。
- 自动化建议：JSON.parse 后逐字段断言。

### SEO-004 文章页 Article 结构化数据
- 优先级：P2
- 类型：SEO
- 涉及代码：src/pages/Blog.jsx JSON-LD
- 前置条件：打开任一文章。
- 步骤：1) 读取 JSON-LD。
- 预期结果：@type 为 Article；headline 与 h1 一致；datePublished 为 ISO 日期。
- 自动化建议：断言字段与格式正则。

### SEO-005 页面间 canonical 不串页
- 优先级：P1
- 类型：SEO
- 涉及代码：各页 Helmet canonical
- 前置条件：无。
- 步骤：1) 依次打开 /products、/quality、/about；2) 读取 canonical。
- 预期结果：每次 canonical 与当前路径一致，不会残留上一页的值。
- 自动化建议：连续导航后断言 canonical 末尾路径。

### SEO-006 站点地图与 robots 可达
- 优先级：P2
- 类型：SEO
- 涉及代码：public/sitemap.xml；public/robots.txt
- 前置条件：站点已部署。
- 步骤：1) 请求 /sitemap.xml；2) 请求 /robots.txt。
- 预期结果：均返回 200 与正确 Content-Type；sitemap 中含首页与产品路径；robots 未误封主要目录。
- 自动化建议：断言状态码与关键文本片段。

### SEO-007 分享卡片元信息
- 优先级：P2
- 类型：SEO
- 涉及代码：src/App.jsx og:*；各页 Helmet
- 前置条件：打开首页与一个产品详情。
- 步骤：1) 读取 og:title、og:description、og:image。
- 预期结果：og:image 为绝对 URL 且可访问（200，非 SVG 占位）；og:title 非空。
- 自动化建议：断言 og:image 请求状态码。

---

## 十九、执行说明与已知缺口

**执行顺序建议**
1. 冒烟：ROUTE 全量 + SAFE-001 + AGE-002 + COOKIE-001（约 15 分钟）。
2. 主线：HOME、PLP、PDP、COA、FORM（每次发版必跑）。
3. 回归：HOT、BLOG、INFO、FAQ、PARTNER、NF、SEO。
4. 专项：AGE、COOKIE、RWD（里程碑或改样式时跑）。

**自动化优先级**
- 建议先自动化 P0 用例：路由、首页 hero、列表筛选、详情缺货控件、COA 查看器、表单校验、404。
- P1 多为数据一致性与 SEO，适合接口 mock + 断言 DOM 属性的轻量脚本。
- P2 以人工抽查为主，重点是窄屏布局与图片质量。

**已知缺口（写用例时未覆盖或需产品确认）**
- BLOG-004 未知 slug 的最终行为依赖实现，用例只断言不崩，需产品确认为回退列表还是 404。
- COA 页 PDF 查看器在移动端 iframe 的行为未实测，只在桌面验证过。
- 定时促销倒计时、库存实时扣减涉及后端状态，未纳入前台店面用例。
- 多语言（pt/es 报价文案）只覆盖 Quote 页的文案键，未做全站语言切换用例。

**维护约定**
- 新增页面时先在 ROUTE 补一条可达性用例，再到对应模块补 2-3 条核心交互。
- 用例编号格式为 `模块-序号`，序号只追加不复用，避免与历史记录冲突。
- 涉及具体行号的用例在改动后需同步更新；行号仅作定位参考，不构成断言依据。


