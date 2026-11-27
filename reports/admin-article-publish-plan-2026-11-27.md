# 后台上传 / 翻译 / 发布流程改造计划

> 目标站点：pepmake.com　仓库：`F:\deomo`　日期：2026-11-27
> 范围：文章批量上传、五语翻译、发布状态机、后台进度弹框。不含前台文章页样式。

---

## 1. 现在到底哪里坏了

一次上传尝试后的实际输出：

```
1 · DE · 正文数字与英文原稿不一致
1 · EN · 已暂存
1 · ES · 译文 FAQ 条目与英文原稿不一致
1 · FR · 译文 FAQ 条目与英文原稿不一致
1 · PT · 待处理
```

对应代码位置与根因：

| # | 现象 | 代码位置 | 根因 |
|---|---|---|---|
| 1 | 三种语言报"校验不一致" | `functions/_utils/article-translation.js:117`、`:129`、`:132` | 校验用的是**字符串级全等**：数字 token 的集合、计量单位、FAQ 条目数与键名，任何一处格式差异都判失败 |
| 2 | DE 报"正文数字不一致" | 同上 `:128-131` | 德语把 `99.89%` 写成 `99,89 %`、把 `10 mg` 写成 `10 mg`（不换行空格）、把 `1,000` 写成 `1.000`，按字面比较必然不等；模型并没有翻错，是校验器太窄 |
| 3 | ES/FR 报"FAQ 条目不 MatCH" | `:117-120` | 模型合并了重复问答、改了键名，或把 FAQ 输出为字符串数组，`Object.keys(source.faq_json[index])` 直接抛错 |
| 4 | 一条失败 → 整批不动 | `workers/article-publication.js:43-45`、`sql/...:article_publication_commit` 触发器 | `Promise.allSettled` 只要有 1 个 rejected 就 `throw`，任务落 `failed`；而发布触发器要求**5 种语言全部 complete 且 error 为空**，于是已完成的 EN 只能停在"已暂存" |
| 5 | PT 永远"待处理" | `workers/article-publication.js:34-36` | 每轮只取 `pending.slice(0,3)`，排序是 `ORDER BY slug, locale`（字母序 de,en,es,fr,pt）。前三轮都被 de/en/es 占满，一失败就整批终止，pt 连开始的机会都没有 |
| 6 | 失败不可恢复 | `functions/api/pepadm.js:129-132` | `retry-publication` 只把 publication 置回 queued，**逐条 error 不清**；`translatePublicationItem` 又只在 `content_json IS NULL` 时重译，等于把同一份模型输出再跑一遍，大概率同样失败 |
| 7 | 进度在左侧栏，能重复点发布 | `src/pages/ArticleEditor.jsx:432-467`（aside 内）、`:196-216` | 进度块塞在"历史文章"侧栏的 `<details>` 里，视觉上像附属信息；`submitPublication` 每次点击都 `crypto.randomUUID()` 新建任务，服务端也没有同稿去重，双击就是两个任务 |
| 8 | 失败信息只有一句话 | `:441` | `item.error` 是裸字符串，没有错误码、没有"差在哪几个数字/哪条 FAQ"，运营只能猜 |

---

## 2. 目标：一条可解释、可重试、不重复的流水线

### 2.1 发布任务状态机

```
draft ──(预检通过)──> queued ──(worker 领取)──> translating
                                                   │
                            ┌──────────────────────┼──────────────────────┐
                            ▼                      ▼                      ▼
                        ready(全部校验通过)       failed(有硬错误)      cancelled(人工中止)
                            │                                              
                            ▼                                              
                        publishing ──> published(触发器放行) ──> 前台可见
```

- **每个语言项独立状态**：`pending → running → verified / failed`，带 `attempts`、`error_code`、`error_detail`、`updated_at`。
- **发布仍保持原子性**（5 语齐全才上线），但"原子"不等于"一条失败整批死"：失败项单独重试，其余项锁定不再重算。
- 若某语言最终无法自动修复，弹框给出两个明确动作：**只重试失败语言** / **回退英文原稿并发布**（需二次确认，写进任务备注）。

### 2.2 翻译执行顺序

改成**按文章轮转，每种语言每轮最多 1 条**：

```
for article in batch:
    ensure en(excerpt)
    for locale in [es, pt, fr, de]:
        enqueue (article, locale)
```

- 优先级：`en` 摘要 → `es` → `pt` → `fr` → `de`，但**每条文章先凑齐五语**，避免 pt/de 被前面批次饿死。
- 单轮并发仍为 3（DeepSeek 限流与 60s 超时不变），但不再"整批取前 3 条"。

---

## 3. 翻译与校验逻辑改造

### 3.1 校验器：从"字面全等"改为"语义等价归一化"

新增 `functions/_utils/article-validation.js`，集中放归一化函数：

1. **数字 token**
   - 统一 Unicode 空格（NBSP / thin space / narrow NBSP → 普通空格）后压缩空白。
   - 小数点归一：按目标语言把 `,` 小数转 `.`（仅当 `,` 后是 1–2 位且不构成千分位时）。
   - 千分位归一：去掉 `.`/空格千分位与 `,` 千分位。
   - 结果比较**多重集合**（排序后数组），不再比较位置。
2. **计量单位**
   - `mg` / `MG` / `Mg` 视为同一；`µg`/`μg`/`mcg` 归一为 `ug`；`%` 前后的空格忽略；`10mg` 与 `10 mg` 等价。
   - 单位与数值绑定后再比较（避免 "10 mg" 被拆成两个 token 导致错配）。
3. **Markdown 结构**
   - 现在 `JSON.stringify(links/images/blocks)` 全等比较 → 改为比较：标题层级序列、图片数量与 URL、链接目标 URL、代码块数量；**不比较**行内格式与段落拆分。
4. **FAQ**
   - 比较 `length` 与每条的 **key 集合**（`question`/`answer` 的实际字段名从源稿推断，不写死）；
   - 允许模型改写 `question`/`answer` 文本；不允许增删条目或改键；
   - 模型偶尔把重复问答合并 → 视为 `FAQ_MERGE`，走修复重试而不是直接判死。

5. **术语表**：保留现有 `glossaryViolations`（COA/HPLC/CAS 等首字母缩写必须原样出现），但把"缺失缩写"降级为 `warning` 写进 `review_notes`，不阻断发布——除非该缩写同时出现在标题/SEO 标题里。

### 3.2 失败分级与自动修复

| 错误码 | 含义 | 处理 |
|---|---|---|
| `PROVIDER_TIMEOUT` / `PROVIDER_HTTP_5xx` | 模型侧抖动 | 指数退避重试 2 次（10s / 30s） |
| `PROVIDER_TRUNCATED` | 输出被截断 | 提高 `max_tokens` 重试 1 次 |
| `NUMERIC_MISMATCH` | 数字多重集不等 | **修复重试**：把差异清单（源有译无 / 译有源无）作为 user 消息回灌，要求"只改这些数字，不重写全文" |
| `UNIT_MISMATCH` | 单位不一致 | 同上，附单位差异 |
| `FAQ_SHAPE` | 条目数/键名不一致 | 修复重试时附源 FAQ 的 JSON 骨架，要求原样保留键 |
| `STRUCTURE_MISMATCH` | 标题/图片/链接结构变了 | 修复重试 1 次；仍失败 → 标记人工 |
| `GLOSSARY_*` | 术语缺失 | 仅 warning，不阻断 |
| `CONTENT_POLICY` | 译文出现源稿没有的断言 | 硬失败，不自动重试，提示人工改写英文原稿 |

修复重试的 prompt 增量（示意）：

```
The previous translation failed these checks: 
- extra numbers: [...]; missing numbers: [...]
- FAQ keys: expected ["question","answer"], got ["q","a"]
Rewrite ONLY the affected fragments. Keep everything else byte-identical.
```

重试上限：2 次自动 + 1 次修复，之后 `failed` 并在弹框里给"复制错误详情"。

### 3.3 幂等与并发

- 客户端 `publicationId` 仍由前端生成 UUID，但**服务端增加同稿守卫**：
  ```sql
  SELECT id, status FROM article_publications p
  JOIN article_publication_items i ON i.publication_id = p.id
  WHERE p.status IN ('queued','ready','translating')
    AND i.slug = ? AND i.locale = 'en' AND i.content_json = ?
  ```
  命中则返回已有 `publicationId`（HTTP 200 而非 202），前端直接接管该任务进度。
- `stagePublication` 前先做 `content_hash`（英文稿 JSON 的 SHA-256 前 16 位）落库，重复提交不再新建任务。
- worker 租约已有 300s，保留；增加 `heartbeat`：每完成一项 `UPDATE lease_until = unixepoch()+300`，避免长任务被第二个 worker 抢走。

---

## 4. 接口契约调整

| 方法 | 路径 | 变化 |
|---|---|---|
| POST | `/api/pepadm` `action=publish-batch` | 返回 `{ publicationId, reused: boolean }`；`reused=true` 时前端不重置进度而是接续 |
| GET | `?publication=<id>` | items 增加 `attempts`、`error_code`、`error_detail`（对象：`{expected, actual, hint}`）、`updated_at`、`duration_ms` |
| POST | `action=retry-publication` | 支持 `{ id, scope: 'failed' \| 'all' }`；`failed` 时只清失败项并重置 `attempts` |
| POST | `action=cancel-publication` | 新增：queued/translating 可取消，worker 检查 `status='cancelled'` 后停止取新项 |
| POST | `action=publish-with-fallback` | 新增：确认后用英文原稿填充缺失语言并发布（触发器需迁移，见 §5） |

`progress` 计算增加 `stage` 字段，前端不再自己拼状态：

```json
{
  "stage": "translating",
  "totals": { "items": 45, "verified": 32, "failed": 3, "pending": 10 },
  "locales": { "en": {"verified":9,"total":9}, "de": {"verified":6,"total":9,"failed":1}, "...": {} },
  "items": [...]
}
```

---

## 5. 数据模型

新增迁移 `sql/migrate-article-publication-progress.sql`：

```sql
ALTER TABLE article_publication_items ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE article_publication_items ADD COLUMN error_code TEXT;
ALTER TABLE article_publication_items ADD COLUMN error_detail TEXT;
ALTER TABLE article_publication_items ADD COLUMN updated_at TEXT;
ALTER TABLE article_publications ADD COLUMN content_hash TEXT;
ALTER TABLE article_publications ADD COLUMN origin TEXT;  -- 'single' | 'batch' | 'backfill'
```

`article_publication_commit` 触发器保持不变（5 语齐全 + 无 error）。`publish-with-fallback` 若启用，需要**单独一条迁移**：触发器在 `fallback_at IS NOT NULL` 时允许 `locale <> 'en'` 的 `content_json` 由英文拷贝而来，并在 `article_translations` 里标记 `is_fallback=1`，前台语言页显示"本页暂无本地化版本"提示。

> 这一步涉及线上 D1，按惯例先在预览库跑一遍，再 `wrangler d1 migrations apply`。

---

## 6. 后台界面

### 6.1 上传区（左侧栏瘦身）

现在左栏同时放了：批量上传、最近任务、补译扫描、发布进度。**只保留上传入口与历史文章列表**，其余全部搬到弹框：

- 「批量上传并发布」：选择 zip/json → 预检（`validate-batch`）→ **弹出预检结果弹框**（篇数、slug、标题、封面是否合规），确认后才发布。
- 单篇「发布」按钮 → 直接开进度弹框。
- 侧栏不再渲染任何 `role=status` 的进度文本（删除 `ArticleEditor.jsx:408` 与 `:432-467`）。

### 6.2 进度弹框（核心）

**阻塞式模态**，不是抽屉、不是侧栏：

```
┌──────────────────────────────────────────────────────────┐
│  正在发布 3 篇文章                              [× 关闭] │  ← 运行中 × 变灰
│  任务 8f3a…  ·  已用 02:14  ·  模型 deepseek-flash       │
├──────────────────────────────────────────────────────────┤
│  总体进度  ████████████░░░░░░  32 / 45 项                │
│  EN 9/9 ✅   ES 9/9 ✅   PT 4/9 ⏳   FR 7/9 ⏳   DE 3/9 ⚠ │
├──────────────────────────────────────────────────────────┤
│  文章 peptide-coa-guide                                  │
│   DE  ⚠ 正文数字与英文原稿不一致                          │
│       源稿 99.89% / 译稿 99,89 %  → 已自动修复，重试中(1/2)│
│   PT  ⏳ 翻译中…                                          │
│  文章 bpc-157-vs-tb-500                                  │
│   ES  ✅ 已校验   FR ✅ 已校验   DE ⏳                   │
├──────────────────────────────────────────────────────────┤
│  [重试失败项] [复制错误详情] [取消任务]      [关闭并后台运行]│
└──────────────────────────────────────────────────────────┘
```

交互规则：

1. **打开即锁**：`document.body` 加 `overflow:hidden`，遮罩层 `position:fixed; inset:0; z-index` 高于 Cookie 条；点击遮罩不关闭。
2. **防二次点击**：
   - 发布按钮在 `publication.status ∈ {queued, translating, ready, publishing}` 时 `disabled`，文案变"发布中…"；
   - 全站 `localStorage['pepmake:publication-lock']` 记录 `publicationId`，刷新页面后自动恢复弹框（读 `?publication=` 轮询）；
   - 服务端同稿守卫兜底（§3.3），即使前端漏锁也不会产生第二个任务。
3. **运行中不可关闭**：`×` 与 Esc 禁用，只保留「关闭并后台运行」——关闭后左栏顶部显示一条小条「任务 8f3a 仍在后台处理（32/45）」，点击重新打开弹框。
4. **失败态**：弹框标题变红底"本批未发布，线上保留原版本"，主按钮 `[重试失败项]`，次按钮 `[回退英文并发布]`（二次确认）。
5. **完成态**：绿色"已发布 3 篇 × 5 语"，列出 5 个语言链接，`[下载五语 Markdown]`。
6. **可访问性**：`role="dialog" aria-modal="true" aria-labelledby`，焦点环 trap，Tab 不逃逸；进度区 `aria-live="polite"`。

### 6.3 轮询策略

- 运行中 2s 一次，`failed/published` 后停止；页面隐藏时（`visibilitychange`）降为 10s，回来立即拉一次。
- 连续 3 次 5xx 才提示"进度刷新失败"，不清空已有数据。

---

## 7. 验收标准

| # | 场景 | 预期 |
|---|---|---|
| 1 | 上传 1 篇德语文案含 `99,89 %`、NBSP | 校验通过并发布，不再误报数字不一致 |
| 2 | 模型故意把 FAQ 合成 1 条 | 自动修复重试 1 次后通过；或标记 `FAQ_SHAPE` 并给出差异 |
| 3 | 模型超时 | 自动退避重试 2 次，弹框显示"重试中 1/2"，任务最终完成 |
| 4 | 三种语言失败、两种成功 | 任务 `failed`，已完成项保持"已校验"不清空；点"重试失败项"只重跑失败 3 项 |
| 5 | 快速双击发布 | 只产生 1 个 publication；第二次点击直接接管第一个任务 |
| 6 | 关掉弹框再刷新页面 | 进度弹框自动恢复，状态与后台一致 |
| 7 | 移动端 390px | 弹框全屏、按钮 44px 可点、不被 Cookie 条遮挡 |
| 8 | 发布成功 | 触发器放行，5 语页面 200，`/blog/<slug>` 与本地化路径都能打开 |
| 9 | 取消任务 | `cancelled`，worker 不再取该项，线上无变化 |

回归：`tests/middleware.test.mjs`、文章接口 207 分支、`npm run build`。

---

## 8. 实施顺序（建议 3 个提交）

**提交 1 — 后端骨架（不动 UI）**
1. `sql/migrate-article-publication-progress.sql`
2. `functions/_utils/article-validation.js`（归一化 + 分级错误）
3. `article-translation.js` 接入新校验器与修复重试
4. `article-publication.js` 按文章轮转、单条重试、attempts
5. `workers/article-publication.js` 只对"硬失败"终止，软失败继续下一项
6. `pepadm.js`：`reused` 返回、`scope=failed` 重试、`cancel-publication`

**提交 2 — 弹框 UI**
7. 新建 `src/components/PublicationDialog.jsx`（进度、失败详情、重试/取消/关闭后台）
8. `ArticleEditor.jsx` 删除侧栏进度块，接弹框与发布锁
9. `src/styles/pages/article-editor.css` 弹框样式 + 390 视口适配

**提交 3 — 兜底发布（可选，需你拍板）**
10. `publish-with-fallback` + 触发器迁移 + 前台"暂无本地化版本"提示

---

## 9. 需要你拍板的三件事

1. **发布原子性**：保持"五语齐全才上线"（当前行为，最安全），还是允许"英文兜底先发"（上线快，但语言页会出现英文）？我建议默认原子，只在弹框里提供显式二次确认的兜底。
2. **自动修复重试上限**：2 次自动 + 1 次修复，是否够？每次修复都会再调一次模型（成本约 ¥0.01/篇·语）。
3. **术语表缺失缩写**：目前是硬失败，我建议降为 warning，只在标题/SEO 标题缺失时才阻断——这会让一批历史文章更容易通过，但也放宽了质量闸门。

---

## 10. 风险

- 归一化放宽后，可能出现"数字格式合法但数值被悄悄改动"（如 99.89 → 99.98）。缓解：归一化只处理分隔符与空格，**数值本身仍严格相等**；同时保留原始字符串 diff 写进 `error_detail` 供人工核查。
- 触发器是线上 D1 的一部分，改动必须走迁移并在预览库演练；兜底发布若启用，前台需配合提示文案。
- 轮转调度会增加单篇文章的等待时间（五语串行），但总吞吐不变；如需更快，可把并发从 3 提到 4（需确认 DeepSeek 配额）。
