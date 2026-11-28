# OxaPay 付款 + 邮件端到端测试与对账兜底（2026-11-28）

## 结论

沙盒付款全链路已跑通并复测两轮：下单 → 生成 OxaPay 会话 → 跳转支付页 → 模拟付款 → webhook 回写 → 订单转 Paid/Confirmed → 站内自动刷新成功页 → 4 封邮件全部 `sent`。

跑通前发现并修复了一个**致命 bug**：webhook 验签用错密钥，导致生产环境**所有** OxaPay 回调被 401 拒绝，已付款订单永远停在 Pending、收不到付款确认邮件。随后按“全部修复”补齐了**回调丢失后的三层对账兜底**、付款后刷新空报价、以及 OxaPay `sandbox` 参数开关。

本轮（第二轮）实测：新订单 `PM-18F4DE19F11F`（$110）在**重构后的结算路径**上完整跑通，付款前状态轮询触发的 OxaPay `inquiry` 兜底查询也被真实记录（`payment_reconcile_checks` order_id=27 @ 05:19:00），随后 webhook 落库结算（05:19:36）。

## 根因

| 项 | 事实 |
| --- | --- |
| 官方规则 | OxaPay 用 **Merchant API Key** 对原始请求体做 HMAC-SHA512，放在 `HMAC` 头 |
| 旧代码 | 只用 `OXAPAY_WEBHOOK_SECRET` 验签（`functions/api/checkout/webhook.js`） |
| 后果 | 该 secret 与商户 key 不是同一个值 → 每次回调 401，`payment_webhook_events` 长期为 0 |
| 证据 | 修复前 `payment_webhook_events` = 0；修复后同一 track 的回调立即落库并完成结算 |

## 修复一：webhook 验签（commit `1ddcac6`）

1. 验签密钥改为 merchant key 优先、`OXAPAY_WEBHOOK_SECRET` 兜底（官方规范 + 向后兼容）。
2. 回调没有 `orderId` 时，按唯一 `track_id` 反查 `payment_attempts` → 订单，不再误判“payload 无效”。
3. 补齐状态：`paying / new` 直接 ack；`underpaid` 走欠款分支，不再 400。
4. 新增 `payment_webhook_debug` 表，被拒回调（含原始报文、验签命中、拒绝原因）留痕——这次正是靠它区分“没收到”与“验签失败”。

## 修复二：对账兜底三层 + 前端入口（commit `522fee1`）

| 层 | 触发时机 | 实现 | 限流 |
| --- | --- | --- | --- |
| ① 状态轮询内联对账 | 客户停留在结账页、每 5 秒轮询 `/api/checkout/status`，订单仍 Pending | 调 OxaPay `POST /merchants/inquiry` 查实际状态，命中 paid/underpaid/expired 就走同一个结算函数 | 每单 120s（`payment_reconcile_checks`） |
| ② 后台机会式扫描 | 任意 status 请求附带（20% 概率，`waitUntil` 不阻塞响应） | 扫 `created_at` 早于 15 分钟的 Pending 单，逐单强制对账 | 全局 300s（`payment_reconcile_state`） |
| ③ 人工补单入口 | 运营手动 | `POST /api/admin/reconcile-payments`：body `{"orderId":"PM-…"}` 单笔强制对账；空 body 批量扫描（limit 20 / 15 分钟前 / force） | 需 admin JWT，缺失或无效 401 |

配套改动：

- 新增 `functions/_utils/payment-settlement.js`：webhook 与对账共用一套结算逻辑（`event_key` 去重 `${trackId}:${status}:${amountCents}`、Underpaid/Overpaid 分支、清购物车、客户付款确认信、员工通知信、超额告警），避免两条路径结算口径不一致。
- 新增 `functions/_utils/oxapay-inquiry.js`：`POST {OXAPAY_INQUIRY_URL}`（默认由 `OXAPAY_API_URL` 派生），8s 超时，`result=100` 归一化 amount/currency/status。
- 新增 `functions/_utils/payment-reconcile.js`：`reconcileOrder` / `sweepPendingPayments`，只处理 `Pending` 且有 `payment_id` 的单，金额币种不符不落账。
- `functions/_utils/oxapay.js`：`site_config.oxapay_sandbox='1'` 时才追加 `sandbox: true`，默认关闭（现在商户号本身是沙盒，不影响）。
- `src/pages/Checkout.jsx`：付款成功时把 `orderNumber/accessToken/amount` 写进 `localStorage.pepmake_last_paid`（7 天有效）；空报价卡片下新增 “Payment already made for PM-xxx — view the order summary” 入口，解决“付款后刷新 `/checkout` 显示空报价”。
- D1 新表：`payment_webhook_debug`、`payment_reconcile_checks`、`payment_reconcile_state`。

## 本轮实测数据

### 订单 A：PM-18F4DE19F11F（重构后结算路径，$110）

| 环节 | 结果 |
| --- | --- |
| 下单 | 05:16:59，`final_total=110`，`payment_id=164085253`（track `164085253`） |
| 兜底查询 | 05:19:00 状态轮询触发 `inquiry`，`payment_reconcile_checks.order_id=27` 留痕，此时未付款故保持 Pending |
| 付款 | 沙盒页「模拟付款」，`pay.oxapay.com/11739336/164085253` |
| webhook | `payment_webhook_events` id=4，`event_key=164085253:paid:11000` |
| 结算 | `payment-settlement.js` 执行：订单 `Paid / Confirmed`，`confirmed_at` 05:19:36 |
| 邮件 | id=18 客户 `[PEPMAKE] Payment Confirmed`、id=19 员工 `[STAFF] Payment - PM-18F4DE19F11F $110.00`，均 `sent` |
| 下单邮件 | id=16 员工新单、id=17 客户 Order Confirmation（05:17:00，均 `sent`） |

### 订单 B：PM-7FACBA589606（$110，第一轮）

| 环节 | 结果 |
| --- | --- |
| 付款 | 模拟付款成功，收据 $110 USD |
| webhook | `payment_webhook_events` id=2，`paid / 11000 USD`，04:47:07 |
| 订单 | `Paid / Confirmed`，`confirmed_at` 04:47:07 |
| 站内 | 结账页 5 秒轮询自动切到 “Payment Successful” |
| 返回网站 | `/checkout?status=return&...` 正常展示订单摘要与金额 |
| 邮件 | id=10 员工新单、id=11 客户下单确认、id=12 员工付款、id=13 客户付款确认，全部 `sent` 且带 Resend `provider_id` |

订单 C `PM-98BA429C8FE9`（track `107775152`，$156）在修复上线后由迟到回调自动补成 Paid/Confirmed，并补发 id=14、15 两封邮件——这就是“回调丢失→兜底/迟到回调”场景的真实样本。

### 兜底机制验证记录

| 项 | 观测 |
| --- | --- |
| 内联对账 | `payment_reconcile_checks` order_id=27 @ 05:19:00（订单 A 未付款时查过 OxaPay，未误结算） |
| 批量扫描 | `payment_reconcile_state.key='sweep'` 多次刷新（05:19:38、05:24:50），说明入口与节流生效；当时唯一陈旧 Pending 单 `PM-11BFD3A88286`（未付款）保持 Pending，符合预期 |
| admin 端点 | 无 Authorization → `401 {"success":false,"error":"Missing or invalid Authorization header."}`；带有效 admin JWT 的通过性未验（无凭据） |
| 空报价入口 | 浏览器实测：`/checkout` 空报价页底部出现 “Payment already made for PM-7FACBA589606 — view the order summary”，点击可回订单摘要 |

## 遗留与风险

1. 邮件只验证到 Resend 受理（`provider_id` + `sent`），未验证真实进箱/垃圾箱；缺 `RESEND_API_KEY` 无法查投递事件。
2. admin 补单端点的**鉴权通过性**未实测（只验了 401 拒绝），首次真实补单建议在后台登录后调一次。
3. `OXAPAY_SANDBOX` 开关未在 D1 配置（当前商户本身是沙盒），切正式商户前需确认该 key 未被误开。
4. 订单 A 的付款成功页在另一个标签完成，原结账页刷新后仍显示上一单 `PM-7FACBA589606` 的 “view the order summary”——`localStorage` 只保留最近一笔，多单并行测试时会互相覆盖，属预期但需知悉。

## 证据

- `shots/oxapay-sandbox-paid-126469897.png` — 沙盒支付完成页（$110）
- `shots/checkout-return-success-110.png` — 从 OxaPay「返回网站」回到站内的成功页
- `shots/checkout-after-payment-empty-110.png` — 修复前付款后刷新 `/checkout` 显示空报价
- `shots/checkout-empty-with-last-paid.png`、`shots/checkout-empty-last-paid-live.png` — 修复后空报价页的“已付款订单”入口
- D1：`orders`、`payment_attempts`、`payment_webhook_events`、`payment_webhook_debug`、`payment_reconcile_checks`、`payment_reconcile_state`、`email_log`
- 部署：`npm run deploy` 两次（新部署 `dccc4cc6.pepmake.pages.dev`），`Compiled Worker successfully`；webhook 无签名探测 401、admin 端点 401、首页含 `data-pepmake-snapshot`
