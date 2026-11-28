# OxaPay 付款 + 邮件端到端测试（2026-11-28）

## 结论

沙盒付款全链路已跑通：下单 → 生成 OxaPay 会话 → 跳转支付页 → 模拟付款 → webhook 回写 → 订单转 Paid/Confirmed → 站内自动刷新成功页 → 4 封邮件全部 `sent`。

跑通前发现并修复了一个**致命 bug**：webhook 验签用错密钥，导致生产环境**所有** OxaPay 回调被 401 拒绝，已付款订单永远停在 Pending、收不到付款确认邮件。

## 根因

| 项 | 事实 |
| --- | --- |
| 官方规则 | OxaPay 用 **Merchant API Key** 对原始请求体做 HMAC-SHA512，放在 `HMAC` 头 |
| 旧代码 | 只用 `OXAPAY_WEBHOOK_SECRET` 验签（`functions/api/checkout/webhook.js`） |
| 后果 | 该 secret 与商户 key 不是同一个值 → 每次回调 401，`payment_webhook_events` 长期为 0 |
| 证据 | 修复前 `payment_webhook_events` = 0；修复后同一 track 的回调立即落库并完成结算 |

## 已部署修复（commit `1ddcac6`）

1. 验签密钥改为 merchant key 优先、`OXAPAY_WEBHOOK_SECRET` 兜底（官方规范 + 向后兼容）。
2. 回调没有 `orderId` 时，按唯一 `track_id` 反查 `payment_attempts` → 订单，不再误判“payload 无效”。
3. 补齐状态：`paying / new` 直接 ack；`underpaid` 走欠款分支，不再 400。
4. 新增 `payment_webhook_debug` 表，被拒回调（含原始报文、验签命中、拒绝原因）留痕——这次正是靠它区分“没收到”与“验签失败”。

## 本次实测数据

订单 `PM-7FACBA589606`（Retatrutide 5mg ×1，US，$39 + $71 运费 = $110）

| 环节 | 结果 |
| --- | --- |
| OxaPay 会话 | track `126469897`，`https://pay.oxapay.com/11739336/126469897` |
| 沙盒标识 | 支付页明确显示「您当前处于 沙盒模式」，按钮为「模拟付款」 |
| 付款 | 模拟付款成功，收据 $110 USD |
| webhook | `payment_webhook_events` id=2，`paid / 11000 USD`，04:47:07 |
| 订单 | `Paid / Confirmed`，`confirmed_at` 04:47:07 |
| 站内 | 结账页 5 秒轮询自动切到 “Payment Successful” |
| 返回网站 | `/checkout?status=return&...` 正常展示订单摘要与金额 |

邮件（`email_log`，全部 `sent`，均有 Resend `provider_id`）：

| id | 收件人 | 主题 |
| --- | --- | --- |
| 10 | support@pepmake.com | [STAFF] New order PM-7FACBA589606 — $110.00 (awaiting payment) |
| 11 | ohbugcn@gmail.com | [PEPMAKE] Order Confirmation - PM-7FACBA589606 |
| 12 | support@pepmake.com | [STAFF] Payment - PM-7FACBA589606 $110.00 |
| 13 | ohbugcn@gmail.com | [PEPMAKE] Payment Confirmed - Order PM-7FACBA589606 |

早期由你创建的三单中，`PM-1A84C9DAC65D`（track `161911649`）也在修复后收到回调，已转 Paid/Confirmed，并补发 2 封邮件（id=8、9）。

## 仍然存在的问题

1. **已付订单卡在 Pending**：`PM-98BA429C8FE9`（track `107775152`，$156）在修复前回调被 401，修复后 OxaPay 未再重试（10 分钟观察无回调），订单仍 `Pending/Pending`，客户没收到付款确认信。系统缺“回调丢失后的对账兜底”。建议在 `pay-status` 轮询里加 OxaPay `inquiry` 兜底（限流 1 次/2 分钟），或定时任务扫 Pending 单。
2. **付款后刷新结账页显示空报价**：付款成功、购物车被清空后，直接刷新 `/checkout` 会显示 “Your quote list is empty”；只有带 `accessToken` 的返回链接才显示成功页。建议订单已付时按 `orderId` 渲染成功态。
3. **代码没有 `sandbox` 参数**：`functions/_utils/oxapay.js` 未传 `sandbox: true`。本次不影响测试（商户号本身是沙盒），但将来切正式 key 时无法靠参数区分环境。
4. 邮件只验证到 Resend 受理（`provider_id` + `sent`），未验证真实进箱/垃圾箱；缺 `RESEND_API_KEY` 无法查投递事件。

## 证据

- `shots/oxapay-sandbox-paid-126469897.png` — 沙盒支付完成页（$110）
- `shots/checkout-return-success-110.png` — 从 OxaPay「返回网站」回到站内的成功页
- `shots/checkout-after-payment-empty-110.png` — 付款后直接刷新 `/checkout` 显示空报价（问题 2 的证据）
- D1：`orders`、`payment_attempts`、`payment_webhook_events`、`email_log`、`payment_webhook_debug`
