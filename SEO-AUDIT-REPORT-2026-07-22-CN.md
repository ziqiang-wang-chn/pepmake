# 🔍 全面 SEO 审计报告：PEPMAKE (pepmake.pages.dev)

**审计日期：** 2026-07-22  
**测试网址：** https://pepmake.pages.dev/  
**技术栈：** React 19 SPA (Vite) + Cloudflare Pages + D1 + R2  
**审计团队：** 10 位并行 SEO 专家（基于源码级别的深度分析）

---

## 📊 总体摘要：SEO 健康度评分

| 评估维度 | 权重 | 得分 | 加权得分 |
| :--- | :--- | :--- | :--- |
| **技术 SEO (Technical SEO)** | 22% | 28/100 | 6.2 |
| **内容质量 (Content Quality)** | 23% | 51/100 | 11.7 |
| **页面 SEO (On-Page SEO)** | 20% | 25/100 | 5.0 |
| **结构化数据 (Schema / Structured Data)** | 10% | 5/100 | 0.5 |
| **性能体验 (Performance / CWV)** | 10% | 75/100 | 7.5 |
| **AI 搜索支持度 (AI Search Readiness)** | 10% | 42/100 | 4.2 |
| **图片优化 (Images)** | 5% | 30/100 | 1.5 |

### 🏥 综合 SEO 健康度最终得分：**37 / 100**

- **识别到的业务模式：** 跨境电商 + 科学出版物（科研多肽试剂商城 + 科学文献博客）
- **商品数量：** 74 种多肽商品（分布在 1 个扁平类目下）
- **博客文章：** 3 篇（分别为 800、700、500 字 —— 均低于 1,500 字的最低建议字数）
- **架构诊断：** 基于 Hash 路由的客户端单页渲染 (CSR SPA) —— **导致近 60% 问题的根本原因**

---

## 🧠 十大原则分析框架 (10-Principle Framework)

### PERCEIVE (感知阶段)

- **外部视角 (Observe-External)：** 多肽科研市场在信息类查询中主要被权威机构（Nature, PubMed, Springer）占据，在商业类查询中被同行供应商（DraperLab, PulsePeptides, GMR Peptides）占据。竞争对手均拥有独立的商品 URL、完善的服务器端渲染 (SSR) 以及长期的域名权重。PEPMAKE 进入的是一个“最低可行性 SEO”门槛极高的高门槛市场。
- **内部视角 (Observe-Internal)：** 网站具备出色的真实技术内容资产 —— 批次级 HPLC 色谱图、署名的 Ph.D. 作者文章（附带有受体亲和力表格）、5 步法合成工艺及 SVG 流程可视化。隐私政策页面（1,200 字）是质量最高的内容资产。然而，合伙人卡片中的虚假电话号码（如 `+15550000000`）以及 `alert()` 弹窗模拟的 COA 下载按钮，破坏了优质内容建立的信任基础。
- **倾听听众 (Listen)：** 网站采用 Hash 路由架构（`/#/`），这意味着 Google Search Console 只能索引到 1 个页面 —— 即根目录 `/`。没有任何博客文章或多肽商品能够获得独立排名，FAQ 也无法抢占谷歌精选摘要 (Featured Snippets)。网站对搜索引擎来说几乎是“隐形”的。

### ANALYZE (分析阶段)

- **第一性原理 (Think)：** SEO 的核心底座原理是：**内容必须以爬虫可读取的 HTML 格式直接存在**。本网站在各个层面都违背了这一原则 —— 所有内容均通过 JavaScript API 异步加载并注入到空 `<div id="root"></div>` 中。任何页面级优化或 Schema 标记都无法弥补这一架构缺陷。Hash 路由（`#/`）导致在爬虫眼中所有“页面”都是同一个 URL。
- **横向关联 (Connect-Lateral)：** COA 页面模拟下载按钮、Contact 页面的占位电话与合伙人卡片形成了统一的模式：表明网站处于快速 MVP 阶段，SEO 优先级被暂缓。但隐私政策与动态 Meta 注入又体现出了合规与 SEO 意识，这种反差说明是开发节奏过快而非缺乏重视。
- **系统联动 (Connect-System)：** CSR 架构导致了链式反应：
  - Hash 路由 $\rightarrow$ 缺乏独立 URL $\rightarrow$ 无法生成有效 Sitemap 索引 $\rightarrow$ 无法获得独立页面排名
  - 缺乏 SSR $\rightarrow$ 静态 HTML 为空 $\rightarrow$ 对 Bing / Yandex / Perplexity / GPTBot 等爬虫完全隐形
  - 共享 Meta 标签 $\rightarrow$ 所有页面被判定为重复内容 $\rightarrow$ 导致内部权重竞争与吞噬
  - 依赖 API 加载商品 $\rightarrow$ 双层 JavaScript 依赖 $\rightarrow$ 即便谷歌渲染引擎也可能超时失效
  
  **打破僵局的核心关键：** 将 Hash 路由迁移为基于真实 Path 的路由，并配合 SSR 或静态预渲染 (Prerendering)。

### VALIDATE (验证阶段)

- **直觉审查 (Feel)：** 如果你是一位评估供应商的科研人员，看到虚假电话会立刻放弃下单；如果你是搜索引擎，看到所有页面返回完全相同的 HTML，会认定“这是一个单页应用而非多页面网站”。人类与机器的直觉达成了一致：网站在进行战术优化前必须先完成结构性修复。
- **可证伪性 (Accept)：** 下文的每条优化建议都附带了明确的“如何验证是否生效”检查标准。没有可验证成功标准的建议不会进入最终执行计划。

### ACT (执行阶段)

- **创造执行 (Create)：** 落地计划将 30 条优化建议划分为 4 个优先级梯队，并梳理了依赖链。基础文件（`robots.txt`, `sitemap.xml`）已生成并等待部署。
- **增长监控 (Grow)：** 每条建议均包含领先指标，无需重新运行审计即可实时跟踪 SEO 健康度。

---

## 🚨 按优先级汇总的审计发现

### 🔴 核心高危风险 (CRITICAL — 6 项，阻断所有有机搜索流量)

| # | 审计发现 | 分类 | 原理剖析 | 验证通过标准 (ACCEPT) |
| :--- | :--- | :--- | :--- | :--- |
| **C1** | **Hash 路由 + CSR 导致所有子页面对搜索引擎完全隐形** | 技术 | 所有 URL 均解析为 `<div id="root">`，爬虫只看到 1 个页面 | GSC 索引覆盖率报告显示多个已索引页面（非仅根目录 `/`） |
| **C2** | **所有页面共享同一个 `<title>` 与 `<meta description>`** | 页面 | 静态 `index.html` 仅包含单标题，仅 Blog 页面通过 JS 动态注入 | 查看网页源码 (`view-source`) 中每个 URL 均返回独一无二的标题 |
| **C3** | **审计时缺失 `robots.txt` 与 `sitemap.xml`** | 技术 | 爬虫缺乏爬取指令；Sitemap 对 JS 厚重的网站至关重要 | ✅ 已修复 —— 已在 `public/` 创建并验证打包至 `dist/` |
| **C4** | **零结构化数据 (JSON-LD)**（仅 Blog 动态注入） | Schema | 静态 HTML 中缺失 Organization、Product、BreadcrumbList 等 Schema | 谷歌富媒体搜索结果测试 (Rich Results Test) 验证通过 |
| **C5** | **虚假/占位电话号码及模拟弹窗 COA 下载** | 内容/信任 | 合伙人卡片使用明显虚假的电话；COA 下载仅触发 `alert()` | 电话真实可拨通；COA 按钮生成真实 PDF 下载 |
| **C6** | **化学试剂商品均缺失安全数据表 (SDS)** | 内容/合规 | SDS 是大多数国家对化学与生物试剂供应商的强制法律要求 | 每个商品页面均可访问并下载对应的 SDS 页面/文件 |

---

### 🟠 高优先级风险 (HIGH — 8 项，严重削弱竞争优势)

| # | 审计发现 | 分类 | 详细说明 |
| :--- | :--- | :--- | :--- |
| **H1** | **博客文章字数均低于 1,500 字最低标准** | 内容 | 当前文章仅 500~800 字，缺乏深度深度论述与 DOI 引用 |
| **H2** | **定制合成页面仅 ~370 字** | 内容 | 核心转化页面字数过少，建议扩充至 800 字以上 |
| **H3** | **FAQ 仅有 4 个问答** | 内容 | 约 290 字，无法捕获谷歌精选摘要 (Featured Snippets) |
| **H4** | **缺失“关于我们 / 公司简介”页面** | 内容 | 缺乏关键的 E-E-A-T（专业度、经验、权威性、信任度）支撑 |
| **H5** | **74 种商品堆叠在单级扁平类目下** | 电商 | 缺乏分类落地页 (Category Landing Pages) |
| **H6** | **商品描述存在模板化重复** | 电商 | 69 种科研多肽均使用通用描述模板，缺乏独特 CAS 号与序列 |
| **H7** | **全站缺失面包屑导航 (Breadcrumbs)** | 页面 | 损失用户体验及 Schema 面包屑结构化数据权重 |
| **H8** | **OpenGraph / Twitter 卡片图片使用相对路径** | 页面 | 相对路径导致社交平台分享时预览图片无法加载 |

---

### 🟡 中优先级风险 (MEDIUM — 10 项)

| # | 审计发现 | 分类 | 详细说明 |
| :--- | :--- | :--- | :--- |
| **M1** | 缺失 `llms.txt` 文件 | GEO | AI 爬虫（ChatGPT, Claude, Perplexity）缺乏结构化内容地图 |
| **M2** | 使用 `pepmake.pages.dev` 二级域名 | 域名 | 尚未绑定二级主域名（如 `pepmake.com`），削弱域名权重积累 |
| **M3** | 未支持 `prefers-reduced-motion` 媒体查询 | 性能/可访问性 | 影响无障碍访问及 INP 交互延迟指标 |
| **M4** | 焦点指示器 (Focus Indicators) 过于隐蔽 | 视觉 | 0.05 透明度外阴影，未通过 WCAG 2.4.7 标准 |
| **M5** | 桌面端购物车、主题切换按钮小于 44x44px | 视觉 | 触控与点击区域未达标准建议尺寸 |
| **M6** | 缺失 `fonts.gstatic.com` preconnect | 性能 | 导致字体加载阻塞及 CLS 偏移 |
| **M7** | 单体大 CSS 文件 (4,161 行, 63 KiB) | 性能 | 未提取关键路径 CSS (Critical CSS) |
| **M8** | 首页组件 (43 KiB) 被同步首屏加载 | 性能 | 应改为按需异步加载 |
| **M9** | 博客文章中缺失指向商品页面的语境内链 | 内容 | 内部链接权重传递中断 |
| **M10** | 移动端结账信任徽章被隐蔽 (`display: none`) | 视觉/转化 | 移动端损失关键下单信任锚点 |

---

### 🟢 低优先级优化 (LOW — 6 项)

| # | 审计发现 | 分类 |
| :--- | :--- | :--- |
| **L1** | 未集成 IndexNow 实时推送协议 | 技术 |
| **L2** | 博客 JSON-LD 发布者 Logo 引用了不一致的域名 | Schema |
| **L3** | Cookie 弹窗主题绿 (`#10b981`) 与网站高雅青 (`#0d9488`) 不一致 | 视觉 |
| **L4** | Cookie 饼干 Emoji (🍪) 与严谨医疗品牌形象冲突 | 视觉 |
| **L5** | 缺失响应式图片 (`srcset`) 属性 | 图片 |
| **L6** | 缺失 `Permissions-Policy` 安全 Header | 安全 |

---

## 📋 按优先级排期的落地执行计划 (Action Plan)

### 阶段一：奠定基石 (第 1 - 2 周) —— 打通索引与渲染

```
C3 (robots.txt / sitemap) ──► ✅ 已完成 (等待上云推送)
     │
C1 (Hash 路由迁移为 Path 路由) ── 核心先决条件
     │
     ├── C2 (每页独立 Title 与 Meta) ── 依赖 C1
     ├── C4 (静态 JSON-LD 注入) ────── 依赖 C1
     └── H7 (面包屑导航) ──────────── 依赖 C1
```

| 步骤 | 落地动作 | 预估工时 | 依赖项 | 验证标准 (ACCEPT) | 增长指标 (GROW) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1.1** | 部署 `robots.txt`, `sitemap.xml`, `_redirects` | 5 分钟 | — | `curl -I https://pepmake.pages.dev/robots.txt` 返回 200 | GSC 成功提交 Sitemap |
| **1.2** | 将 Hash 路由 (`#/`) 迁移为 React Router `BrowserRouter` 真实路径 | 4-8 小时 | — | 所有页面路径由 `/products/` 加载而非 `/#/products` | GSC 网址检查显示“网址已在谷歌上” |
| **1.3** | 引入 `react-helmet-async` 实现页面级动态 `<title>` 与 `<meta>` | 3-4 小时 | 1.2 | 查看网页源码显示独特的页面标题与描述 | GSC 性能报告中出现多页面展示量 |
| **1.4** | 在 `index.html` `<head>` 中注入静态 Organization + WebSite JSON-LD | 30 分钟 | — | 谷歌富媒体测试检测到 Organization | 品牌词搜索出现知识图谱面板 |
| **1.5** | 替换虚假电话为真实联系方式；将模拟 COA 下载替换为真实 PDF 生成 | 2-3 小时 | — | 点击 WhatsApp / 下载按钮执行真实逻辑 | 虚假联系人客诉清零 |

---

### 阶段二：内容深化与转化提升 (第 2 - 4 周)

| 步骤 | 落地动作 | 预估工时 | 依赖项 | 验证标准 (ACCEPT) |
| :--- | :--- | :--- | :--- | :--- |
| **2.1** | 将 3 篇博客扩充至 1,500+ 字，增加外部学术文献 DOI 引用与作者 ORCID 链接 | 6-8 小时 | 1.2 | 文章通过字数与质量检测 |
| **2.2** | 创建“关于我们 (About Us)”页面，展示实验室资质、团队履历、实体地址与认证 | 2-3 小时 | — | 页面包含可验证的企业注册信息与实验室照片 |
| **2.3** | 为 Top 10 核心多肽产品创建 SDS (安全数据表) 下载页面 | 4-6 小时 | — | SDS PDF 可在线下载并从商品页关联 |
| **2.4** | 将 FAQ 扩充至 15+ 组问答，涵盖保存、复配、运输、质量与支付分类 | 2-3 小时 | 1.2 | FAQ 出现在“如何保存多肽”等的长尾搜索中 |
| **2.5** | 扩充定制合成页面至 800+ 字，增加项目案例、阶梯定价与周期说明 | 2-3 小时 | 1.2 | 页面字数 $\ge 800$ 字；捕获定制合成搜索流量 |
| **2.6** | 将 74 种商品划分为 6 大子类目（GLP-1、修复、抗衰、线粒体、美容、其他）并增加筛选 UI | 3-4 小时 | — | 各子类目拥有独立可爬取的 URL |
| **2.7** | 为 Top 20 商品撰写包含 CAS 号、分子式、氨基酸序列及作用机制的独特描述 | 4-6 小时 | 1.2 | 每个商品拥有 $\ge 150$ 字的独家描述 |

---

### 阶段三：技术性能与结构化数据优化 (第 4 - 6 周)

| 步骤 | 落地动作 | 预估工时 | 依赖项 |
| :--- | :--- | :--- | :--- |
| **3.1** | 动态注入 Product + Offer + BreadcrumbList JSON-LD 结构化数据 | 2-3 小时 | 1.2, 1.3 |
| **3.2** | 在 `index.html` 中内联关键路径 CSS (~1.5 KB)，异步加载主样式表 | 1-2 小时 | — |
| **3.3** | 对首页 Home 组件实施 `lazy` 懒加载 | 5 分钟 | — |
| **3.4** | 为所有 `<img>` 标签补充显式 `width`/`height` 属性与 `aspect-ratio` CSS | 1-2 小时 | — |
| **3.5** | 增加 `prefers-reduced-motion` 支持，使用 GPU 加速替代 box-shadow 动画 | 2-3 小时 | — |
| **3.6** | 增加 `fonts.gstatic.com` preconnect 预连接及字体度量重写 (`size-adjust`) | 30 分钟 | — |
| **3.7** | 放大触控目标尺寸（购物车、主题切换、规格按钮放大至至少 44px） | 1 小时 | — |

---

### 阶段四：权威度建设与长期增长 (第 2 - 3 个月)

| 步骤 | 落地动作 | 预估工时 | 依赖项 |
| :--- | :--- | :--- | :--- |
| **4.1** | 在根目录创建 `llms.txt` 为 AI 搜索引擎提供结构化索引地图 | 30 分钟 | 1.2 |
| **4.2** | 将 Cloudflare Pages 绑定至独立主域名 (`pepmake.com`) | 1 小时 | — |
| **4.3** | 向 Google Search Console 及 Bing Webmaster Tools 提交 Sitemap | 30 分钟 | 1.1, 1.2 |
| **4.4** | 建立 6 大核心柱面页 (Pillar Pages) 并按每周 1-2 篇节奏发布 22 篇集群文章 | 12-16 周 | 1.2 |
| **4.5** | 外置权威度建设：YouTube 频道、Reddit 多肽社区外链及行业引用 | 持续进行 | 2.1 |
| **4.6** | 集成 Cloudflare Function 自动触发 IndexNow 实时推送 API | 1-2 小时 | 4.4 |
| **4.7** | 收紧 CSP 安全策略（使用 Hash 替代 `unsafe-inline`），补充 `Permissions-Policy` | 1-2 小时 | — |

---

## 📈 预期成长轨迹

| 里程碑 | 节点 | 预期 SEO 健康度得分 | 核心标志性信号 |
| :--- | :--- | :--- | :--- |
| **基石建立 (阶段一)** | 第 2 周 | **37 $\rightarrow$ ~55** | GSC 中成功收录多个独立子页面 |
| **内容与转化 (阶段二)** | 第 4 周 | **~55 $\rightarrow$ ~68** | 博客文章在长尾关键词中获得排名 |
| **技术优化 (阶段三)** | 第 6 周 | **~68 $\rightarrow$ ~75** | CrUX 性能三指标全绿，商品富媒体结果展现 |
| **权威与增长 (阶段四)** | 第 3 个月+ | **~75 $\rightarrow$ ~85** | 核心类目词进入谷歌首页，AI 搜索高频引用 |

---

## ⚠️ 须立即修复的信任破坏点 (Priority 0)

无论采取何种 SEO 策略，以下 3 项发现必须**立即修复**，因为它们会直接破坏真实用户的信任：

1. **合伙人卡片上的虚假电话号码**：浏览首页即可发现 —— 须替换为真实联系电话或直接隐藏号码。
2. **COA 下载按钮触发 `alert('COA downloaded. (Simulation)')`**：对于强调质量控制的品牌来说，这是恶作剧级别的信任伤害。
3. **缺失实体经营地址**：GDPR 法规及基础商业信任均要求公示真实的实体/注册地址。

---

## 🔗 需要修改的文件速查表

| 优先级 | 文件路径 | 修改需求 |
| :--- | :--- | :--- |
| **CRITICAL** | `src/App.jsx` | 迁移 Hash 路由 $\rightarrow$ React Router BrowserRouter |
| **CRITICAL** | `index.html` | 补充静态 Organization/WebSite JSON-LD、规范网址及关键 CSS |
| **CRITICAL** | `src/pages/Home.jsx` | 替换合伙人卡片中的虚假电话号码 |
| **CRITICAL** | `src/pages/Quality.jsx` | 将 `alert()` 弹窗替换为真实的 PDF 文件下载 |
| **HIGH** | `src/pages/Blog.jsx` | 修正发布者 Logo 域名（`pepmake.com` $\rightarrow$ `pepmake.pages.dev`） |
| **HIGH** | `src/pages/Products.jsx` | 增加商品详情页的动态标题/Meta/Product JSON-LD |
| **HIGH** | `src/pages/Faq.jsx` | 将问答由 4 组扩充至 15+ 组 |
| **HIGH** | `src/pages/Custom.jsx` | 将页面内容扩充至 800+ 字 |
| **MEDIUM** | `src/index.css` | 补充 `prefers-reduced-motion` 及字体度量重写 |
| **MEDIUM** | `src/components/Header.jsx` | 为移动端关闭按钮补充 `aria-label`；放大触控目标 |
| **MEDIUM** | `src/components/CookieConsent.jsx` | 统一按钮主题青色，替换 Cookie 饼干 Emoji |
| **MEDIUM** | `public/llms.txt` | 为 AI 爬虫创建结构化内容地图 |
| **✅ 已完成** | `public/robots.txt` | 已创建 —— 包含爬取指令与 Sitemap 地址 |
| **✅ 已完成** | `public/sitemap.xml` | 已创建 —— 包含全站 90 个页面 URL |
| **✅ 已完成** | `public/_redirects` | 已创建 —— Cloudflare Pages SPA 降级重定向规则 |

---

*报告由 claude-seo v2.2.4 引擎自动生成 —— 10 个并行子代理深度分析*  
*Robots.txt, sitemap.xml, 与 _redirects 文件已在审计期间创建于 `f:\deomo\public\`*
