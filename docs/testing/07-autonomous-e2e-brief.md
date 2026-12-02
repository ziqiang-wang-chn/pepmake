# 07 全自主端到端点击测试（生产 + 沙盒支付）

> 目标：让一个 AI 在**生产站点**上自己跑完 473 条用例，包括真实下单与 OxaPay 沙盒付款，最后交出可验收的报告。
> 前提：支付处于沙盒、后台密码与测试身份已提供、写操作有预算上限。

---

## 0. 你先要确认/准备的 6 件事

| # | 事项 | 为什么 | 怎么给 |
| --- | --- | --- | --- |
| 1 | **沙盒证明** | 生产 key 一旦不是 sandbox，点付款就是真钱 | 在 D1 `site_config` 里确认 `OXAPAY_SANDBOX=1`（或 `OXAPAY_API_URL` 指向沙盒域名）；把这条写进指令，要求它先自证再付 |
| 2 | **可收信邮箱** | 订单确认、发货、分销验证码都会真发邮件 | 一个 catch-all：`qa+<批次>-<序号>@你的域名` |
| 3 | **后台密码** | /bossx 的订单、发货、手工确认、对账都要登录 | 只用密码，无用户名；限流 5 次/5 分钟 |
| 4 | **测试分销账号** | 注册要邮箱验证链接，AI 打不开邮箱就拿不到 | 直接给它一个已激活账号 + 主码，或给它邮箱收信权限 |
| 5 | **写操作预算** | 测试订单不会自动消失，也没有删除接口 | 例如：≤20 单、单笔 ≤$150、支付 ≤12 次、表单 ≤6 次 |
| 6 | **清理口径** | 订单/表单/分销账号会留在生产库 | 约定邮箱前缀 `qa+`，事后按附录 SQL 清理（先 SELECT 再删） |

---

## 1. 主提示词（复制给执行 AI）

```text
你是全自主端到端测试执行员。目标：在 PEPMAKE 生产站点上，用浏览器模拟真实用户，把给定的 473 条用例逐条执行完，并交出可验收的证据。整个过程你自主决策、自主续跑，不要中途问我"要不要继续"。

【最终交付（缺一不算完成）】
1) runs/final/results.jsonl：473 行，每行一条用例的执行结果
2) runs/final/REPORT.md：统计、FAIL 分级清单、BLOCKED 原因、环境缺陷、疑似缺陷、与用例原文的偏差
3) runs/final/screenshots/：关键步骤截图（新文件名，不复用路径）
4) runs/final/orders.json：你创建过的每一张订单（订单号、金额、用途用例、支付状态、后续动作）
5) runs/final/state.json：断点续跑状态（已执行 ID、待执行 ID、已用写操作预算）

【环境与授权（生产写操作白名单）】
- 站点：https://pepmake.com，英文站；桌面 1440x900 必测，标 RWD 的加 390x844。
- 允许的写操作：加购、提交订单、点击 OxaPay 沙盒付款、提交联系/定制/反馈表单（测试身份）、注册 1 个测试分销账号、后台发货与写备注、后台手工确认（仅兜底时用）。
- 不允许：真实资金支付（除沙盒自证后）、删除任何数据、修改代码/配置/部署、支付真实退款、给真实客户发消息、压测或并发轰炸、改后台密码。

【第 0 步：沙盒自证（不做完不许付款）】
1) 用最便宜的商品建一单（US 地址，确保有运费卡）。
2) 打开返回的 payLink，截图，检查 URL/页面是否明确为 sandbox/test 环境。
3) 若页面没有沙盒标识、或提示真实收款：立刻停止所有支付动作，写 BLOCKED（原因：sandbox_unverified），继续跑不涉及支付的用例，并在报告里置顶。
4) 沙盒确认后，记录第一次成功支付的订单号、金额、支付后订单状态（Paid/Pending）。

【身份与数据规范（便于事后清理）】
- 邮箱：qa+<批次号>-<序号>@<我的域名>；姓名 QA Test；电话 +10000000000；地址 TEST 123, Test City, CA 90001。
- 国家固定 US（有运费卡）；商品固定用最便宜规格，除非该用例明确要求其他。
- 分销账号只注册 1 个；表单每个接口最多提交 2 次；同一邮箱不复用注册。

【写操作预算（超了必须停）】
- 下单 ≤20 次；支付 ≤12 次；后台发货 ≤5 次；手工确认 ≤2 次；表单提交 ≤6 次；分销注册 ≤1 次。
- 每做一次写操作，立刻更新 orders.json / state.json；写前先确认该用例原文确实要求写。

【限流与节奏（不遵守会自伤）】
- 结账 8 次/10 分钟（按 IP）→ 两次提交订单间隔 ≥80 秒。
- 后台登录 5 次/5 分钟 → 密码错一次就停，不要试。
- 运费接口 120 次/分钟；促销码 20 次/分钟；分销注册 5 次/10 分钟。
- 遇到 429：读 Retry-After，退避 60 秒，记录下来，不要重试轰炸。

【执行方法】
- Playwright（Node，仓库根目录跑；chromium.launch({ channel:'chrome', args:['--no-proxy-server'] })）。若遇到 Cloudflare 挑战，改用 headed 模式，不要绕过验证码。
- 开场固定预处理：addInitScript 注入 pepmake_age_verified=1；注入 pepmake_cookie_consent（necessary/analytics/marketing/preferences 全 true）。
- 等待用 networkidle + 目标可见/文本出现，不用固定 sleep；图片断言前先滚动到位。
- 每条用例：开始打印 [开始] <ID>，结束打印 [结果] <ID> PASS|FAIL|BLOCKED，并追加写入 results.jsonl。
- 每 30 条写一次 state.json 检查点；进程重启后从 state.json 继续，不重复已完成的写操作。
- 每 100 条重读一次用例原文，防止跑偏成自由探索。

【证据标准】
- PASS：URL + 断言的选择器与实际文本 + 截图路径；涉及接口的给请求/响应关键字段。
- FAIL：URL + 最小复现步骤（1,2,3）+ 预期 vs 实际 + 截图 + console/network 证据。
- BLOCKED：缺什么（凭据/沙盒/数据），一句话；不要猜。
- 支付相关用例额外要求：订单号、支付前后 payment_status、webhook 是否在 5 分钟内把订单置为 Paid。

【支付链路校验（重点）】
- 付款后回到 /checkout?status=return&orderId=...&accessToken=...，页面应显示已支付。
- 若 5 分钟仍 Pending：先查 /api/checkout/status（用页面里保存的 token），仍 Pending 则判 FAIL（支付回调未生效），并用后台 manual-confirm 兜底把订单推到 Paid，在报告里标注"webhook 未生效，已人工兜底"。
- 订单查询、后台发货、发货邮件触发，都要用同一张已支付订单串起来，形成一条完整链路证据。

【自主续跑规则（这是"全自主"的关键）】
- 除以下 4 类硬阻塞，不要停下来问我：
  a) 沙盒自证失败；b) 写操作预算用尽；c) 连续 3 次 5xx；d) 缺少我明确提供的凭据（后台密码/分销账号）。
- 其余情况：能推断就推断，推断不了标 BLOCKED 并继续下一条。
- 每完成一个阶段（只读 → 交易 → 后台 → 平台层），输出一次阶段性小结（不复述已跑内容，只给新增统计与阻塞）。
- 全部跑完后，再输出最终报告，并把"需要我人工处理的事项"列成清单。

【阶段建议（你可自行调整顺序，但写操作必须在沙盒自证之后）】
P1 只读：01-smoke 的 8 条自动化 + 31 条 SMK + 02-storefront 全部 125 条
P2 交易：03-commerce 的 CART/CHK/PROMO/PAY/ORD/PROOF 部分，按"一单到底"串起来
P3 后台：ADM（发货、备注、手工确认、对账）、DASH（分销看板）
P4 平台：04-platform 用 HTTP 断言为主（curl/Playwright request），不要用点击
P5 回归：所有 FAIL 用新 context 复跑一次，确认不是偶发；仍未过的写进报告
```

---

## 2. 附件与命令

```bash
# 全量清单（分批导出，防止一次塞太多）
node scripts/export-test-batch.mjs --chapter 01-smoke-p0.md --full --out runs/b1-smoke.md
node scripts/export-test-batch.mjs --chapter 02-storefront.md --full --out runs/b2-storefront.md
node scripts/export-test-batch.mjs --chapter 03-commerce.md --full --out runs/b3-commerce.md
node scripts/export-test-batch.mjs --chapter 04-platform.md --full --out runs/b4-platform.md
```

把 `docs/testing/06-ai-agent-brief.md`（通用规则）+ 本文件（自主模式）+ 上面的批次文件一起给它。

---

## 3. 你怎么盯它

| 信号 | 说明 |
| --- | --- |
| results.jsonl 行数增长 | 每 15 分钟看一眼，停了就是卡住 |
| orders.json 订单数 | 超过预算立刻叫停 |
| 后台订单列表出现 `qa+` 订单 | 确认写入生效，也便于清理 |
| 邮件箱 | 用 catch-all，避免真实客户收到测试邮件 |
| 429 增多 | 它在超速，要求放慢 |

**三个抽查动作**：随机挑 3 条 PASS 让它给证据；挑 1 条 FAIL 让它复现；比对 results.jsonl 总数与清单条数是否守恒。

---

## 4. 跑完怎么清理（先 SELECT，再 DELETE；建议在我确认后执行）

```sql
-- 0) 先盘点（不要跳过）
SELECT id, order_number, email, final_total, payment_status, order_status, created_at
FROM orders WHERE email LIKE 'qa+%@%' ORDER BY id DESC;

-- 1) 订单相关（按外键顺序）
DELETE FROM payment_webhook_events WHERE order_id IN (SELECT id FROM orders WHERE email LIKE 'qa+%@%');
DELETE FROM payment_attempts      WHERE order_id IN (SELECT id FROM orders WHERE email LIKE 'qa+%@%');
DELETE FROM order_items           WHERE order_id IN (SELECT id FROM orders WHERE email LIKE 'qa+%@%');
DELETE FROM orders                WHERE email LIKE 'qa+%@%';

-- 2) 表单
DELETE FROM contact_messages WHERE email LIKE 'qa+%@%';
DELETE FROM custom_inquiries WHERE email LIKE 'qa+%@%';

-- 3) 分销（先看再删）
SELECT id, email, main_code, status FROM partners WHERE email LIKE 'qa+%@%';
-- 确认没有真实佣金/扣款关联后：
-- DELETE FROM partner_sessions WHERE partner_id IN (SELECT id FROM partners WHERE email LIKE 'qa+%@%');
-- DELETE FROM partner_codes    WHERE partner_id IN (SELECT id FROM partners WHERE email LIKE 'qa+%@%');
-- DELETE FROM partner_deductions WHERE partner_id IN (SELECT id FROM partners WHERE email LIKE 'qa+%@%');
-- DELETE FROM partners WHERE email LIKE 'qa+%@%';

-- 4) 点击追踪（可选，量大可留）
-- DELETE FROM traffic_clicks WHERE created_at >= '<跑测开始时间>';
```

> 购物车与 abandoned_checkouts 按 cookie 会话隔离，一般过期即失效；若量大再单独清。

---

## 5. 最容易翻车的 8 个点

1. **没验证沙盒就付款**——本指令的第一优先级是自证，报告里必须有沙盒截图。
2. **webhook 没通**：订单停在 Pending，看着像支付失败，其实是 HMAC/回调问题；用 manual-confirm 兜底并记录。
3. **重复下单**：地址页刷新会重建订单？先用 state.json 记录上一次 orderNumber，重跑时先查状态。
4. **邮件外发**：订单确认 + 员工通知都会发；必须用 catch-all 邮箱，别用真实客户地址。
5. **限流**：结账 8/10 分钟最容易踩；两单间隔 80 秒。
6. **后台登录限流**：密码错一次就锁 5 分钟，把密码一次给对。
7. **分销验证链接**：注册后账号是 pending，必须点邮件里的 verify 链接；AI 打不开邮箱就会卡住 PTN 全部用例。
8. **生产快照缓存**：验收不要带 `x-prerender-fresh`；排障才用。
