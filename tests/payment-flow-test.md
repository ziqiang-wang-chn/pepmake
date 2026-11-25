# PEPMAKE 支付流程端到端测试

## 测试环境准备

```bash
# 1. 启动本地服务
npx wrangler pages dev dist --port 8788 &
npx vite --port 8080 &

# 2. 确认 D1 数据库中有种子数据
npx wrangler d1 execute pepmake-db --local --command="SELECT COUNT(*) FROM products;"
# 应返回 7

npx wrangler d1 execute pepmake-db --local --command="SELECT COUNT(*) FROM product_specs;"
# 应返回 13

npx wrangler d1 execute pepmake-db --local --command="SELECT COUNT(*) FROM partners;"
# 应返回 3

npx wrangler d1 execute pepmake-db --local --command="SELECT COUNT(*) FROM shipping_rates;"
# 应返回 > 0
```

---

## 场景 1: 无优惠码直接下单

### 步骤

```bash
# Step 1: 提交订单
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Dr. Test User",
    "customerEmail": "test@laboratory.com",
    "customerPhone": "+1-555-0199",
    "shippingCountry": "US",
    "shippingAddress": "123 Research Blvd, Suite 100, Boston, MA",
    "postalCode": "02110",
    "items": [
      {"id": "bpc-157", "spec_id": 1, "name": "BPC-157", "spec": "5mg/vial x 10 vials", "quantity": 2, "price": 230},
      {"id": "semaglutide", "spec_id": 8, "name": "Semaglutide", "spec": "5mg/vial x 10 vials", "quantity": 1, "price": 340}
    ],
    "promoCode": null
  }'
```

### 验证点

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | HTTP 状态码 | 200 |
| 2 | `success` | `true` |
| 3 | `orderNumber` | 匹配 `/^PM-[A-F0-9]{12}$/`（新格式 12 位十六进制；旧 8 位订单仍兼容） |
| 4 | `finalTotal` | = `(230×2 + 340×1) - 0% = 800.00` + 运费 - 免邮？|
| 5 | `discountApplied` | `false` |
| 6 | `payLink` | 非空 URL（OxaPay 返回） |
| 7 | 价格未被客户端篡改 | `finalTotal` = 数据库价格 × 数量 + 运费 |

### 数据库验证

```bash
npx wrangler d1 execute pepmake-db --local --command="
  SELECT order_number, customer_name, subtotal, shipping_fee, final_total, payment_status
  FROM orders WHERE customer_email = 'test@laboratory.com' ORDER BY id DESC LIMIT 1;
"

npx wrangler d1 execute pepmake-db --local --command="
  SELECT oi.product_name, oi.specification, oi.unit_price, oi.quantity
  FROM order_items oi JOIN orders o ON oi.order_id = o.id
  WHERE o.order_number = 'PM-XXXXXXXX';
"
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 8 | DB 中价格 | 与 product_specs 表一致（`230` 和 `340`） |
| 9 | DB 中数量 | `2` 和 `1` |
| 10 | payment_status | `Pending` |

---

## 场景 2: 使用优惠码下单（含自推荐检测）

```bash
# 先用 SARAH20 验证优惠码
curl -s "http://localhost:8788/api/checkout/validate-code?code=SARAH20"

# 预期: discountRate=0.10, commissionRate=0.10
```

```bash
# 用 SARAH20 下单，且客户邮箱 = 合伙人邮箱 sarah@pepmake.com（自推荐）
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Sarah Self-Referral",
    "customerEmail": "sarah@pepmake.com",
    "customerPhone": "+1-555-0100",
    "shippingCountry": "US",
    "shippingAddress": "456 Partner Ave",
    "postalCode": "10001",
    "items": [
      {"id": "bpc-157", "spec_id": 1, "name": "BPC-157", "spec": "5mg/vial x 10 vials", "quantity": 1, "price": 230}
    ],
    "promoCode": "SARAH20"
  }'
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | `discountApplied` | `true`（折扣已应用） |
| 2 | `isSelfReferral` | `true`（自推荐检测生效） |
| 3 | `finalTotal` | = `230 × 0.9 + 运费`（10% 折扣，无佣金） |
| 4 | DB `partner_commission_amount` | `0`（佣金为 0） |

---

## 场景 3: 价格篡改攻击测试

```bash
# 发送客户端篡改的价格（price: 0.01）
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Hacker",
    "customerEmail": "hacker@evil.com",
    "customerPhone": "+999",
    "shippingCountry": "US",
    "shippingAddress": "Hack St",
    "postalCode": "00000",
    "items": [
      {"id": "bpc-157", "spec_id": 1, "name": "BPC-157", "spec": "5mg/vial x 10 vials", "quantity": 1, "price": 0.01}
    ]
  }'
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | HTTP 状态码 | 200（订单创建成功，但价格来自 DB） |
| 2 | `finalTotal` | = `$230.00`（DB 价格，非 0.01） |

```bash
# 发送不存在的 spec_id（DB 查不到）
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Hacker2",
    "customerEmail": "hacker2@evil.com",
    "customerPhone": "+999",
    "shippingCountry": "US",
    "shippingAddress": "Hack St",
    "postalCode": "00000",
    "items": [
      {"id": "nonexistent", "spec_id": 99999, "name": "Fake Product", "spec": "N/A", "quantity": 1, "price": 0.01}
    ]
  }'
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 3 | `success` | `false` |
| 4 | `error` | 包含 "Could not verify pricing" |

---

## 场景 4: Webhook 支付回调测试

```bash
# 模拟 OxaPay 支付成功回调（需要先有一个 Pending 订单）
ORDER_NUM="PM-XXXXXXXXXXXX"  # 替换为实际订单号（新格式 12 位十六进制）
TRACK_ID="OXA-TEST-12345"

# 无 HMAC 签名 — 应 503（未配置 OXAPAY_WEBHOOK_SECRET）或 401（已配置）
curl -s -X POST http://localhost:8788/api/checkout/webhook \
  -H "Content-Type: application/json" \
  -d "{
    \"orderId\": \"$ORDER_NUM\",
    \"status\": \"paid\",
    \"amount\": 800.00,
    \"currency\": \"USD\",
    \"trackId\": \"$TRACK_ID\"
  }"
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | 无 HMAC 签名时 | 未配置 OXAPAY_WEBHOOK_SECRET：503；已配置：401 Invalid signature |
| 2 | 有有效 HMAC 时 | 订单状态更新为 Paid |
| 3 | **重放攻击**：再次发送相同回调 | "Already processed"（去重键 = trackId + status + amount） |
| 4 | DB 状态 | payment_status 保持 'Paid'（未被覆盖） |
| 5 | **币种校验**：currency 传 "EUR" | 400 拒绝（订单币种为 USD，回调币种必须一致） |
| 6 | **欠付**：amount 传 1.00 | 订单置 Underpaid，不发货 |
| 7 | **欠付后补款**：同一 trackId 再发 amount=800.00 | 订单恢复为 Paid（去重键含金额，补款回调不被吞） |
| 8 | **旧会话守卫**：为同一订单重新生成支付会话（新 trackId）后，用旧 trackId 回调 | 不覆盖新会话状态（UPDATE 带最新 attempt 守卫） |

---

## 场景 5: Admin API 认证测试

```bash
# A. 无 Token — 应全部 401
curl -s -o /dev/null -w "%{http_code}" http://localhost:8788/api/admin/orders
# 预期: 401

curl -s -o /dev/null -w "%{http_code}" http://localhost:8788/api/admin/partners
# 预期: 401

curl -s -o /dev/null -w "%{http_code}" http://localhost:8788/api/admin/shipping-rates
# 预期: 401

# B. 伪造 Token — 应 401
curl -s -H "Authorization: Bearer fake.jwt.token" http://localhost:8788/api/admin/orders
# 预期: {"success":false,"error":"Invalid or expired admin token."}

# C. 登录获取有效 Token
TOKEN_RESP=$(curl -s -X POST http://localhost:8788/api/admin/login \
  -H "Content-Type: application/json" \
  -d "{\"password\":\"${ADMIN_PASSWORD}\"}")
echo "$TOKEN_RESP"
TOKEN=$(echo "$TOKEN_RESP" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# D. 用有效 Token 请求
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8788/api/admin/orders
# 预期: {"success":true,"orders":[...]}
```

---

## 场景 6: 并发余额双花测试

```bash
# 模拟同一合伙人同时发起 2 个使用 Store Credit 的订单
# （需要先有一个有余额的合伙人账号）

PARTNER_CODE="SARAH20"
CREDIT_PAYLOAD='{
  "customerName":"Concurrent Test",
  "customerEmail":"concurrent@test.com",
  "customerPhone":"+123",
  "shippingCountry":"US",
  "shippingAddress":"Test",
  "postalCode":"00000",
  "items":[{"id":"bpc-157","spec_id":1,"name":"BPC-157","spec":"5mg/vial x 10 vials","quantity":1,"price":230}],
  "partnerLoggedCode":"'"$PARTNER_CODE"'",
  "useCredit":true,
  "creditAmount":9999
}'

# 同时发送 2 个请求
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" -d "$CREDIT_PAYLOAD" &
curl -s -X POST http://localhost:8788/api/checkout/submit \
  -H "Content-Type: application/json" -d "$CREDIT_PAYLOAD" &
wait

# 验证: 两次扣款总额不应超过实际余额
npx wrangler d1 execute pepmake-db --local --command="
  SELECT partner_id, SUM(amount) as total_deducted
  FROM partner_deductions
  WHERE partner_id = (SELECT id FROM partners WHERE main_code = '$PARTNER_CODE')
  GROUP BY partner_id;
"
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | 两次扣款总额 | ≤ 合伙人的可用余额 |
| 2 | 第二次 INSERT 尝试 | 因 UNIQUE(partner_id, order_id) 约束而失败 |

---

## 场景 7: 隐私合规验证

```bash
# A. 合伙人看板电话脱敏
curl -s "http://localhost:8788/api/partner/dashboard?code=SARAH20" | grep customerPhone
# 预期: 掩码格式如 "+1***0199"

# B. Admin 看板邮箱脱敏
TOKEN=$(获取 admin token)
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8788/api/admin/partners | grep email
# 预期: 掩码格式如 "sa***h@pepmake.com"
```

---

## 场景 8: 安全加固回归（本次审查修复项）

```bash
# A. Origin 校验: 跨域生成支付链接 — 应 403
curl -s -X POST http://localhost:8788/api/checkout/pay-link \
  -H "Content-Type: application/json" \
  -H "Origin: https://evil.example.com" \
  -d "{\"orderId\": \"PM-XXXXXXXXXXXX\"}"
# 预期: 403 Invalid request origin.（无 Origin 头，如邮件链接直接导航，仍放行）

# B. 凭证上传限流: 同一订单 1 小时内第 6 次上传 — 应 429
curl -s -X POST "http://localhost:8788/api/checkout/upload-proof?orderId=PM-XXXXXXXXXXXX&accessToken=xxx" \
  -F "proof=@receipt.png"
# 预期: 第 6 次返回 429 Too many proof uploads.

# C. Admin 手动确认状态守卫: 对已 Abandoned 订单 approve — 应 409
curl -s -X POST http://localhost:8788/api/admin/manual-confirm \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"orderNumber\": \"PM-XXXXXXXXXXXX\", \"action\": \"approve\"}"
# 预期: 409 Order is not in a state that can be approved.

# D. 访问令牌过期: 订单 payment_access_token_expires_at 改为过去后
#    用 accessToken 查询状态 — 应拒绝
# 预期: 过期令牌不再返回订单详情（30 天 TTL；历史订单无 expires 值按旧逻辑兼容）
```

| # | 检查项 | 预期结果 |
|---|--------|---------|
| 1 | 跨域 pay-link | 403；同源/无 Origin 正常 |
| 2 | upload-proof 限流 | 每订单每小时 5 次，超出 429 |
| 3 | manual-confirm 守卫 | 非 Pending 订单 approve/reject 均拒绝 |
| 4 | accessToken TTL | 过期令牌失效；legacy 无 expires 记录不受影响 |

---

## 一键运行

```bash
# 运行全部 API 测试
bash tests/api-test.sh http://localhost:8788

# 手动按 checklist 过前端
open http://localhost:8080
```
