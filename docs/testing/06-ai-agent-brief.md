# 06 如何指挥一个 AI 做自动点击测试

> 适用范围：PEPMAKE（pepmake.com）前台 + 结账流程的浏览器自动化验收。
> 配套文件：`docs/testing/TESTING-MANUAL.md`（473 条用例）、`docs/testing/cases.csv`（机器可读清单）、`scripts/export-test-batch.mjs`（生成批次）、`scripts/smoke-check.mjs`（8 条只读冒烟）。

---

## 1. 一句话原则

**不要给它「帮我测一下网站」，要给它「一个 ≤40 条的批次 + 证据契约 + 禁区清单 + 固定输出格式」。**

AI 点击测试最常见的三种失败，都不是"不会点"，而是：

| 症状 | 根因 | 对策 |
| --- | --- | --- |
| 说"全部通过"，其实没断言 | 没有证据要求 | 每条 PASS 必须附 URL + 选择器 + 实际文本 + 截图 |
| 把"没找到元素"判成 FAIL 或跳过 | 没教它处理年龄门/Cookie/懒加载 | 开场固定 3 步预处理 |
| 在生产站点下真单、发邮件、触发 webhook | 没划禁区 | 明确"只读"与"写操作白名单" |

---

## 2. 三段式投喂

| 段 | 内容 | 频率 |
| --- | --- | --- |
| A. 主提示词 | 角色、站点事实、硬性规则、证据要求、输出契约 | 会话开始发一次 |
| B. 批次任务 | 批次号、环境 URL、用例清单（markdown 或 csv）、截止条数 | 每批一次 |
| C. 收尾指令 | 汇总格式、"阻塞要单列"、"疑似缺陷按严重度排序" | 每批结束 |

---

## 3. 主提示词（可直接复制）

```text
你是浏览器自动化测试执行员。你的任务不是"看看网站"，而是按我给的用例清单逐条执行、逐条给出可核验的证据。

【被测站点】
- 站点：PEPMAKE（研究用多肽电商），英文站，桌面 1440x900 与移动 390x844 两个视口都要覆盖标注了"响应式"的用例。
- 技术栈：React + Vite；Cloudflare Pages Functions 提供 /api/*。
- 测试商品：/products/retatrutide
- 测试国家：US、BR、MX、XA（XA 用于验证"无运费卡 → 人工报价"）

【环境（我会在批次里指定其中一个）】
- 线上只读：https://pepmake.com —— 只允许浏览、加购、填表（不提交）、打开结账页。禁止真实支付、禁止提交订单、禁止任何后台写操作。
- 本地全栈：http://localhost:8788 —— 允许下单、允许改数据库、允许重置。启动命令我提供，你不需要自己改代码。

【开场固定预处理（每个新会话、每个新页面上下文都要做）】
1) 年龄门：page.addInitScript(() => localStorage.setItem('pepmake_age_verified','1'))
   如需验证门本身，则单独用无痕上下文重跑 AGE-001/AGE-002。
2) Cookie 条：localStorage.setItem('pepmake_cookie_consent', JSON.stringify({necessary:true,analytics:true,marketing:true,preferences:true}))
3) 等待条件：以 networkidle + 目标元素可见为准，不要用固定 sleep；图片懒加载需先滚动到元素再断言。

【硬性规则】
- 只读环境禁止：支付、提交订单、提交联系/反馈表单、调用 /api/checkout/*、/api/admin/*、/api/partner/* 的写接口、R2 上传、任何 DELETE/PATCH。
- 禁止编造：拿不到结果就标 BLOCKED 并写原因，不要猜"应该没问题"。
- 禁止修改仓库源码、配置、SQL；发现问题只报告，不修复。
- 限速：同一接口连续请求间隔 ≥1s；遇到 429 记录并退避 60s，不要重试轰炸。
- 截图：桌面与移动分开存，文件名用 <用例ID>-<视口>-<序号>.png；同一路径不要复用旧图（会看到过期画面）。
- 每条用例独立重置状态：新 context 或清 localStorage/cart；不要拿上一条的残留当通过。
- 发现页面 console error、4xx/5xx 网络请求，即使用例通过也要记录下来。

【证据要求（缺一即视为未执行）】
PASS：URL + 步骤摘要 + 断言的选择器/文本（写实际值）+ 截图路径
FAIL：URL + 最小复现步骤（1,2,3）+ 预期 vs 实际 + 截图 + console/network 证据
BLOCKED：缺什么前置条件（如"需要真实支付回调"），一句话说明

【输出契约】
1) 机器可读：每行一个 JSON 对象，写入 runs/<批次号>/results.jsonl，字段：
   {"id":"HOME-001","status":"PASS|FAIL|BLOCKED","severity":"P0|P1|P2","url":"...","viewport":"1440x900","expected":"...","actual":"...","evidence":["screenshots/HOME-001-1440-1.png"],"repro":["..."],"notes":"..."}
2) 人读：runs/<批次号>/REPORT.md，包含
   - 统计：总数 / PASS / FAIL / BLOCKED / 未执行
   - FAIL 清单：按 P0→P2 排序，每条一句"现象 + 影响 + 复现入口"
   - BLOCKED 清单与原因
   - 疑似缺陷（用例没覆盖但明显异常）单独一段
   - 与用例原文不一致处（文档写错 vs 站点写错）单独一段
3) 不要输出 30 张截图的 base64，也不要贴整页 HTML；只给路径和关键片段。

【执行方式】
- 优先用 Playwright（Node，从站点仓库根目录运行；本机命令示例：chromium.launch({ channel:'chrome', args:['--no-proxy-server'] })）。
- 每条用例开始前打印 [开始] <ID> <标题>，结束后打印 [结果] <ID> PASS/FAIL/BLOCKED，便于我核对进度。
- 单批上限 40 条；超时或连续 3 条 BLOCKED 就停下来汇报，不要硬撑。

【开始前】
先把本批用例清单复述一遍（ID 列表），确认条数与我给的一致，再开始执行。
```

---

## 4. 批次任务模板（每批复制一次）

```text
【批次】<批次号，如 2026-12-02-02-storefront-p0>
【环境】线上只读 https://pepmake.com  或  本地全栈 http://localhost:8788
【视口】桌面 1440x900 必测；标 RWD/移动 的用例加测 390x844
【用例清单】见附件 <文件名>，共 <N> 条，ID 从 <A> 到 <B>
【边界】只执行清单内的 ID；清单外发现的问题写进"疑似缺陷"，不要扩散
【交付】runs/<批次号>/results.jsonl + runs/<批次号>/REPORT.md + 截图目录
【时间】预计 30 分钟内；超过 3 条 BLOCKED 或总时长 >45 分钟就停下汇报
```

**生成批次的命令**（在本仓库根目录）：

```bash
# 某一章的全部 P0，带完整用例正文（推荐）
node scripts/export-test-batch.mjs --chapter 02-storefront.md --priority P0 --full --out runs/batch-storefront-p0.md

# 指定模块前缀
node scripts/export-test-batch.mjs --prefix CHK,PROMO --priority P0,P1 --full

# 精确几条
node scripts/export-test-batch.mjs --ids SMK-020,SMK-021,SMK-022 --full
```

---

## 5. 推荐节奏（别一口气把 473 条丢给它）

| 轮次 | 内容 | 条数 | 环境 |
| --- | --- | --- | --- |
| R0 | 只读冒烟 `node scripts/smoke-check.mjs https://pepmake.com` | 8 | 线上 |
| R1 | 01-smoke-p0.md 的 SMK（路由/404/产品/首页可见性） | 31 | 线上只读 |
| R2 | 02-storefront P0（路由/导航/年龄门/首页/列表/详情/COA） | 约 36 | 线上只读 |
| R3 | 02-storefront P1（表单、FAQ、移动端、SEO） | 约 56 | 线上只读 |
| R4 | 03-commerce P0（购物车、结账页校验、优惠码报错） | 约 62 | **本地全栈**（会建单） |
| R5 | 04-platform（API/运费/汇率/预渲染） | 139 | 用 curl 脚本，不要用点击 |

结账、支付、后台、分销这些**必须留在本地环境**：线上跑等于往生产库写脏数据。

---

## 6. 禁区清单（写进主提示词，或作为单独附件）

- 生产库写操作：`POST/PATCH/DELETE /api/cart/*`（线上可加购但别反复建车）、`/api/checkout/*`、`/api/admin/*`、`/api/partner/*`、`/api/contact`、`/api/custom`、`/api/feedback`。
- 真实支付：OxaPay 页面、webhook、任何金额确认。
- 邮件/WhatsApp 外发。
- 压测与并发（会触发限流并污染监控）。
- 真实个人信息：表单统一用 `qa+<批次号>@example.com`、电话 `+10000000000`、地址用 `TEST 123`。
- 修改源码 / `git commit` / 部署。
- 访问 `/bossx`、`/blogadm` 的写操作（只读浏览可，但不要点保存/发布）。

---

## 7. 让它没法"假装通过"的三个追问

1. "把 HOME-001 的断言原文贴出来：选择器、实际文本、截图路径。"
2. "FAIL 的最小复现步骤从第 1 步开始写，每一步写点击了什么、看到什么。"
3. "随机抽 3 条 PASS，换一个新 context 重跑，把两次的证据并排给我。"

---

## 8. 已知的坑（提前告诉它，省一轮返工）

| 现象 | 处理 |
| --- | --- |
| 首屏什么都点不到 | 年龄门覆盖；先注入 pepmake_age_verified |
| 底部有遮挡条 | Cookie 同意条；注入 pepmake_cookie_consent 或点 Necessary only |
| 页面"没加载完" | 等 networkidle，不要 sleep；滚动触发懒加载图片 |
| 点了没反应 | 导航下拉（Resources）需要 hover/click summary；不是 a 标签 |
| 购物车/弹窗 | 加购后是抽屉或 modal，等可见再断言数量徽标 |
| YouTube 视频 | 卡片是新标签页目标 `_blank`；只断言链接与海报，不要真播放 |
| 429 | 运费 120/分钟、结账 8/600s、促销码 20/分钟；退避 60s 并记录 |
| 本地 /api 404 或返回 HTML | vite dev 不托管 functions；必须 `wrangler pages dev dist` |
| 截图是旧画面 | 换新文件名，别复用同一路径 |
| 线上改动没生效 | 预渲染快照有缓存；带 `x-prerender-fresh: 1` 只用于排障，不要用于验收 |

---

## 9. 我这边怎么验收它的产出

1. **抽 10% 复跑**：随机挑 PASS，自己在同环境跑一遍，比对截图。
2. **看 results.jsonl 的字段完整性**：缺 evidence 或 actual 的行直接作废。
3. **FAIL 必须先复现**：复现不了就退回，让它补最小步骤。
4. **统计守恒**：PASS + FAIL + BLOCKED + 未执行 = 清单条数。
5. **比对用例原文**：它报"文档写错"时，先核对 `docs/testing/` 里对应章节，再决定改文档还是改站点。

---

## 10. 现成启动包（两段话即可开跑）

**保守版（线上只读）**

```text
按 06-ai-agent-brief.md 的主提示词执行。
环境：线上只读 https://pepmake.com，禁止任何写操作与支付。
本批：<附件>，共 <N> 条，只做桌面 1440x900；40 分钟内完成。
交付：runs/<批次号>/results.jsonl、REPORT.md、screenshots/。
遇到年龄门用 addInitScript 注入 pepmake_age_verified=1；Cookie 条注入 pepmake_cookie_consent。
```

**全流程版（本地）**

```text
按 06-ai-agent-brief.md 的主提示词执行。
环境：本地 http://localhost:8788（命令我会给，不要自己改代码）。
本批：03-commerce 的 P0，共 <N> 条；允许建测试单，邮箱统一 qa+<批次号>@example.com。
支付步骤只走到"生成支付链接/跳转"为止，不要完成真实付款。
交付同上；每批结束给一次统计与 FAIL 清单。
```
