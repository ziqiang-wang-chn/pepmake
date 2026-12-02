# 08 展示层与内容一致性专项

> 为什么单列：功能用例（点击、跳转、接口）全过，页面仍可能"看起来是坏的"——图片 404、文本溢出、COA 表格空白、价格显示 NaN、prerender 快照与实时渲染不一致。
> 本专项要求：**功能断言 + 展示断言同时通过才算 PASS**。

对应已有用例：COA-001..011、COAP-001..010、HOME-006/008、HOT-003、PDP-001..010、RWD-004 已覆盖交互与数据回退；本专项补"视觉/内容完整性"。

---

## A. 单页展示判定（7 条，全部为断言）

| # | 检查 | 判定方式 |
| --- | --- | --- |
| 1 | 结构 | h1 唯一；主容器宽度正常；无横向滚动：`document.documentElement.scrollWidth <= innerWidth + 1` |
| 2 | 内容 | 关键区块非空（标题/列表项/卡片数 > 0）；无 `undefined`/`null`/`NaN`/`[object Object]` 文本 |
| 3 | 图片 | 所有 `img` `naturalWidth > 0`；lazy 图滚到底后加载；无 404；alt 存在 |
| 4 | 排版 | 文本不溢出容器：`el.scrollWidth <= el.clientWidth + 2`；关键元素 bounding box 不相交 |
| 5 | 数据一致 | 页面展示值 = 接口/manifest 值（抽样比对）；价格格式统一 `$x.xx`；英文站无中文残留 |
| 6 | 控制台 | 0 个 console error、0 个 React hydration warning；连刷两次内容一致 |
| 7 | 双端 | 1440x900 全量；390x844 扫关键页（首页/PDP/COA/结账） |

---

## B. COA 页（/quality）专项

1. **结构**：h1 存在；两个 h2（"Peptide COA Lookup" / "What we test, and what the numbers mean"）；确认 **Visualized Process 与 YouTube 视频区块已移除**（这是故意删的）。
2. **数据源**：`/api/coa-manifest`、`/api/coa-list` 正常；接口失败时回退 `content/coa-manifest.json` + `content/coa-lab-reports.json`，数量与卡片数一致。
3. **报告卡字段**：名称、批次号、日期、实验室徽标、报告类型徽标、PDF 链接（target/rel 正确）、缩略图。
4. **交互**：搜索（输入 + 回车 + 清空）、无结果空态、类型筛选 `factory_coa`、lab 筛选、筛选与搜索叠加、`?report=<id>` 深链选中、非法 id 回退首条。
5. **内容抽查（关键）**：随机抽 10 条报告，打开 PDF/图片：HTTP 200、可读、**批次号与卡片一致**。
6. **异常**：断网或接口 500 时仍能浏览（回退 manifest）；缩略图 404 时有占位而非破图。
7. **390 宽**：卡片单列、筛选可用、无横向滚动。

---

## C. 全站展示扫描（数据驱动，不要只点首屏）

| 范围 | 数量 | 每页断言 |
| --- | --- | --- |
| 产品详情 PDP | 100 | 名称/化学名/规格/价格/COA 徽标/主图/加购按钮/面包屑 |
| 分类列表 PLP | 17 | 商品数、排序、空分类、加载更多 |
| 博客文章 | 35 | 标题、日期、正文图片、相关文章、锚点 |
| 首页 | 1 | hero、**Visualized Process（5 步，位于 Top-Trending Research Peptides 之上、Batch COA 之下）**、COA 轮播、热门卡、反馈区 |
| About | 1 | 8 张工厂图、4 条视频缩略图；**不得出现 Trusted Partners / Ketong / Qiaochi** |
| 信息页 | 若干 | contact / faq / shipping / quality / partner / 404 |

首页额外：Visualized Process 的 5 步（Solid-phase Synthesis → Prep-HPLC → Sterile Filtration → Lyophilization → QC & Sealing）能自动轮播，切换时文字与图示同步。

---

## D. 展示巡检脚本要求

新建 `scripts/display-sweep.mjs`（只读）：

```js
// 输入：content/catalog-products.json / content/coa-manifest.json / sitemap
// 每页：
//   goto(url) → waitForLoadState('networkidle') → 滚到底触发 lazy → 回顶
//   采集：brokenImages、overflowEls、consoleErrors、missingText、scrollWidth
//   截图：runs/display/<slug>-1440.png（fullPage）
// 输出：runs/display/display-report.json（url/viewport/断言各字段/截图）
// 390 只扫关键页
```

判定细则：
- `brokenImages` = `[...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc)`
- `overflowEls` = 遍历可见元素，`scrollWidth > clientWidth + 2` 且 `overflow !== 'hidden'`
- `missingText` = 页面对应的必填字段（PDP 的名称/价格；COA 卡的批次/日期）在 DOM 中找不到
- 页面文本里出现 `undefined|NaN|null` 直接 FAIL

---

## E. 追加到主提示词的一段（粘贴用）

```text
【展示层专项（与功能断言同时做，任一不过即 FAIL）】
每个页面除功能步骤外，必须采集并断言：
- 结构：h1 唯一；document.scrollWidth <= innerWidth+1（无横向滚动）
- 内容：关键区块非空；页面文本不得出现 undefined/null/NaN/[object Object]
- 图片：所有 img naturalWidth>0（滚到底触发 lazy 后再判定）；无 4xx；alt 存在
- 排版：可见元素 scrollWidth <= clientWidth+2；关键元素 bounding box 不相交
- 控制台：0 console error、0 hydration warning；刷新两次内容一致
- 双端：1440 全量，390 扫首页/PDP/COA/结账

COA 页（/quality）必须逐项验证：
1) h1 + 两个 h2；确认 Visualized Process 与 YouTube 视频区块已移除
2) 报告卡字段：名称/批次/日期/实验室/类型徽标/PDF 链接/缩略图
3) 搜索（输入+回车+清空）、无结果空态、类型筛选、lab 筛选、组合筛选、?report= 深链、非法 id 回退
4) 随机抽 10 条报告打开 PDF/图片：HTTP 200、可读、批次号与卡片一致
5) 接口 500/断网时回退 manifest 仍可浏览；缩略图 404 有占位
6) 390 宽卡片单列、筛选可用、无横向滚动

全站展示扫描（数据驱动，逐页截图）：
- 100 个 PDP、17 个 PLP、35 篇博客、首页、About、信息页、404
- 首页：Visualized Process 位于 Top-Trending Research Peptides 之上、Batch COA 之下，5 步能自动轮播
- About：8 张工厂图 + 4 条视频缩略图；不得出现 Trusted Partners/Ketong/Qiaochi
- 输出 runs/display/display-report.json（逐页字段）+ 每页 fullPage 截图

证据要求：FAIL 必须给"元素定位 + 实测值"（如 img.cert-thumb naturalWidth=0, src=...）；禁止只写"看起来正常"。
```

---

## F. 如何单独投喂这一批

```bash
node scripts/export-test-batch.mjs --prefix COA,COAP,HOME,HOT,PDP,PLP,BLOG --full --out runs/b5-display.md
```

配合 `06-ai-agent-brief.md`（规则）+ `07-autonomous-e2e-brief.md`（权限/预算）一起给执行 AI。
