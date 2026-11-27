# 文章后台上传/翻译/发布修复记录

日期：2026-11-27　仓库：`F:\deomo`
关联计划：`reports/admin-article-publish-plan-2026-11-27.md`

## 一、按计划落地了什么

### 1. 翻译校验：从字面比较改为数值/结构归一化

新增 `functions/_utils/article-validation.js`：

- 数字按**数值**比较，不再按字符串比较：`99.89` 与 `99,89`、`11.95` 与 `11,95`、`1.500` 与 `1,500` 都判为相同；真实改数（`99.89 → 98.89`）仍然报错，并给出 `missing / extra` 明细。
- 单位独立归一：`µg/μg/mcg` 统一、`10 mg` 与 `10 mg`（不换行空格）等价、`99.89 %` 与 `99.89%` 等价。
- FAQ 只校验**条数与键名**，允许译文改写问答文字；合并/丢条报 `FAQ_SHAPE` 并附具体差异。
- Markdown 结构仍比较标题层级、列表、表格、链接与图片目标，但不再因段落拆分误判。
- 专业缩写缺失从"硬失败"降为 `GLOSSARY_MISSING` 警告，写入 `review_notes`，在弹框里以灰字提示。

### 2. 翻译失败可修复，不再一条错全批死

`article-translation.js`：

- 模型调用错误分级：`PROVIDER_TIMEOUT / PROVIDER_HTTP / PROVIDER_TRUNCATED / PROVIDER_JSON / PROVIDER_FAILED / PROVIDER_CONFIG`，前四类自动退避重试 2 次（8s / 20s，可用 `ARTICLE_RETRY_DELAY_MS` 覆盖）。
- 校验失败不直接抛出：把**差异清单**回灌给模型做"只改这些片段"的修复，最多 2 轮；仍失败才落 `TranslationError(code, message, detail)`。
- 错误详情（缺哪些数字、多哪些、FAQ 哪条不对）随 item 一起入库。

`article-publication.js`：

- item 的 `error` 列改为存 JSON：`{code, message, detail, attempts}`；旧的纯文本错误由 `decodeItemError` 兼容解析为 `LEGACY`。
- `publicationProgress` 同时返回 `error`（人类可读）与 `errorInfo`（结构化）。

### 3. 调度不再饿死语言

`workers/article-publication.js`：

- 排序改为"每篇文章先凑齐 en → es → pt → fr → de"，每轮取 3 条；葡萄牙语不会再排在最后被前面失败拖死。
- 每次调度只处理一批（保持原有时长边界），失败项记录后继续推进其余项；待无新项可做时再判定 `failed`，并汇总"哪几篇哪个语言哪个错误码"。
- 保留 300s 租约与 finally 释放。

### 4. 重复提交不会建第二个任务

`functions/api/pepadm.js` + `article-publication.js`：

- `publish-batch / publish` 先按英文稿生成指纹（slug + 标题 + 正文 + SEO + FAQ + indexable），与 `queued/ready/translating` 任务比对；相同则返回原 `publicationId` 且 `reused: true`。
- 响应新增 `reused`；前端拿到不同 id 时接管已有任务而不是重置。
- `retry-publication` 支持 `scope: 'failed' | 'all'`；`cancel-publication` 新增，可中止 queued/ready/translating。

### 5. 进度改成阻塞式弹框

新增 `src/components/PublicationDialog.jsx`：

- 全屏遮罩 + `role="dialog" aria-modal` + 焦点环 trap + 锁 body 滚动；层级 10050，高于 Cookie 条。
- 头部：任务号、状态、进度条、`X / Y 项已校验 · N 项失败`、EN/ES/PT/FR/DE 分语言 chip。
- 逐项列表：slug、语言、状态（待处理/翻译中/已校验/已发布/失败），失败项展示错误码、人话说明、缺/多数字、FAQ 具体问题；`review_notes` 警告灰字显示。
- 底部动作随状态切换：失败 → 重试失败项 / 全部重试；运行中 → 取消任务；已发布 → 下载五语 Markdown；始终有"关闭并后台运行"。
- 运行中禁 `X` 与 Esc；关闭后侧栏显示一条任务小条，点击重开；刷新页面时若任务仍在跑/失败会自动弹回。

`ArticleEditor.jsx`：

- 删除侧栏里原来的 `逐篇查看`、`已暂存`、`重试`、下载链接等整块进度 UI。
- 发布按钮在 `submittingPublication || queued/ready/translating` 时置灰，文案改"正在发布…"；弹框遮罩同时阻断底层点击。
- 关闭弹框 → 记 `dialogDismissed`，避免轮询把它又弹回来。

`article-editor.css`：弹框、chip、进度条、错误行、任务条样式；720px 以下全屏底部抽屉，按钮 44px。

## 二、验证

- `node --test scripts/test-article-publication.mjs`：3/3 通过（含原子发布、失败后重试成功、重复提交合并为同一任务、缩写缺失仅警告）。
- 校验器单测：德语 `99,89 %` 通过；`99.89 → 98.89` 报 `NUMERIC_MISMATCH`；FAQ 键名不符报 `FAQ_SHAPE`。
- `npx vite build` 通过。
- 模拟接口（拦截 `/api/pepadm`）实测弹框：桌面 1280 与移动 390 均正常渲染，失败项错误详情、chip、按钮分组正确。

## 三、与计划的偏差（有意为之）

- **未加数据库迁移**：`attempts / error_code / error_detail` 改为写进现有 `error TEXT` 列的 JSON，避免线上 D1 未迁移时后台直接报错；`content_hash` 用"英文稿指纹实时比对"替代，靠现有 `queued/ready` 任务即可判重。
- **每次调度仍只跑一批**：计划里写了"轮转调度"，实际保留"单次一批 + 轮转选条"，避免单次 Worker 调用过长；进度靠前端 3s 轮询补齐。
- **未做"英文兜底发布"**：该动作需要改发布触发器，风险高于收益，暂不启用；失败仍保持"线上保留原版本"。

## 四、上线注意

1. 代码部署后，历史 `failed` 任务里的纯文本 error 会显示为 `LEGACY`，点"重试失败项"即可清空重跑。
2. `ARTICLE_RETRY_DELAY_MS` 仅用于测试置 0，生产不要设置。
3. 若线上 Cron 触发频率低于每分钟，长文章队列会显得慢；可把 `workers/article-publication.js` 的单批数量从 3 调大，但需同步观察 180s 模型超时与请求配额。
