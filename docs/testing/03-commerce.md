# 03 购物车 / 结账 / 支付 / 订单 / 分销佣金 测试用例

> 范围：`functions/api/cart/*`、`functions/api/checkout/*`、`functions/api/partner/*`、`functions/api/admin/*`、`functions/_utils/{cart,cart-session,checkout-service,order-number,order-access,oxapay,payment-settlement,payment-reconcile,partner-rules,admin-auth}.js`、`src/pages/{Checkout,Quote,Affiliate,PartnerSignup,Admin}.jsx`、`src/components/AdminQuote.jsx`、`src/lib/shippingSelection.js`、`sql/schema.sql` 中的 commerce 表、`tests/partner-*.test.mjs`。
> 约定：所有 POST/PATCH/DELETE 的 JSON 请求均以 `Content-Type: application/json` 发送；金额单位除特别注明外为美元；时间均为 UTC 存储；`<valid>` 表示数据库中真实存在的 `product_specs.id`。

## 覆盖范围与统计

**用例总数：178 条**（P0 62 / P1 77 / P2 39）。类型分布：功能 55、边界 34、数据一致性 30、异常 25、权限 22、性能 9、兼容性 3。

| 模块 | 前缀 | 用例数 | 主要断言面 |
| --- | --- | --- | --- |
| 购物车 | CART | 16 | cookie 会话、版本乐观锁、数量/行数边界、410 废弃端点、遗留迁移 |
| 结账提交 | CHK | 26 | 限流、幂等键、字段校验顺序、运费/手动报价、0 元单、502 恢复 |
| 优惠码与 credit | PROMO | 20 | 子码/主码、自推荐、费率封顶、credit 互斥与额度、usage_count |
| 支付回调与结算 | PAY | 21 | HMAC 签名、事件幂等、容差、失败/超额、迟到付款、对账节流 |
| 订单查询与状态机 | ORD | 20 | 授权、decline、pay-link、草稿恢复、resume-order 合并 |
| 支付凭证 | PROOF | 8 | 10MB 限制、R2 key 清洗、状态流转、限流 |
| 分销账户 | PTN | 20 | 注册/验证/登录、单会话、子码费率与越权 |
| 分销看板 | DASH | 8 | 点击数、佣金口径、脱敏、余额、旧 schema 回退 |
| 管理后台 | ADM | 19 | 鉴权/超管、列表分页、发货、手工确认/驳回、对账、只读收件箱 |
| 点击追踪 | CLICK | 6 | 码归属、无去重、IP 回退、UA 截断 |
| 前端流程 | UI | 10 | 推荐码预填、credit 互斥、sync 重试、轮询、档位选择 |
| 规则单测 | TEST | 4 | partner-rules / partner-wiring 静态护栏 |

**已知待确认点**（用例中已标注，不阻塞执行，需以部署环境实测回填）：

1. `PATCH /api/cart/sync` 缺省 `version` 时是「无条件写入」还是 400/409（CART-006）。
2. `shippingCountry` 传小写 `us` 是否被接受（CHK-009）。
3. 地址/姓名中的 `< > { }` 是拒绝还是清洗落库（CHK-010）。
4. `code` 含非法字符时返回 400 还是 404（PROMO-003）。
5. webhook 缺 `currency` 是否按 USD 默认放行（PAY-014）。
6. 不足额订单的通知邮件具体文案（PAY-010）。
7. `track-click` 命中主码时 `campaign_code` 落库值（CLICK-004）。
8. `shippingSelection` 传入停用档 `cardKey` 时是否允许选中（UI-007）。


**功能模块清单**

1. 购物车（CART）：会话 cookie、GET/PATCH、版本乐观锁、商品校验、遗留会话迁移、外链分销绑定、已废弃端点。
2. 结账提交（CHK）：限流、幂等键、字段校验、空车、运费/手动报价、订单落库、0 元单、支付会话失败恢复。
3. 优惠码 / 推荐码 / store credit（PROMO）：validate-code、自推荐、费率快照、credit 与折扣互斥、credit 额度扣减。
4. 支付回调与结算（PAY）：签名校验、事件幂等、足额/不足额/失败、超额、迟到付款、对账节流。
5. 订单查询与状态机（ORD）：status、pending、decline、resume、resume-order、convert、pay-link。
6. 支付凭证（PROOF）：multipart 上传、体积限制、R2 key、状态流转。
7. 管理后台（ADM）：登录鉴权、订单列表/发货、手动确认/驳回、对账、分销商汇总、区域伙伴、成本、运费、消息只读。
8. 分销账户（PTN）：注册、邮箱验证、登录/登出、会话唯一性、子码 CRUD 与费率约束。
9. 分销看板与佣金（DASH）：订单投影、脱敏、佣金合计、扣减与可用余额。
10. 点击追踪（CLICK）：格式校验、主码/子码归属、IP/UA 落库。
11. 前端流程（UI）：本地存储、推荐码预填、credit 互斥、运费选择、支付轮询、状态文案。
12. 规则单测（TEST）：partner-rules 与 partner-wiring 的断言点。

---

## 1. 购物车（CART）

行为说明：购物车以 `pepmake_cart` cookie（64 位小写 hex token，Max-Age 2592000 秒，HttpOnly、SameSite=Lax、https 下加 Secure）标识；服务端 `session_id = SHA-256(token)` 小写 hex，首次访问执行 `INSERT OR IGNORE carts(version=0)`。`GET /api/cart` 返回 `{success:true, items, version, linkedPartnerId, updatedAt}`；`PATCH /api/cart/sync` 用 `version` 做乐观锁，冲突返回 409 且回传 `serverItems/serverVersion`。单次 PATCH 体积上限 32000 字节、items ≤ 50、qty 1–999、同一 spec 合并后 ≤ 999；spec 不存在返回不可用错误。旧端点 `/api/cart/:sessionId` 与 `/api/cart/lookup-by-email` 固定 410。

### CART-001 首次访问创建购物车会话
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/cart/index.js、functions/_utils/cart-session.js
- 前置条件：无 `pepmake_cart` cookie 的干净浏览器。
- 步骤：1) 请求 `GET /api/cart`（不带 cookie）。 2) 记录响应头 `Set-Cookie`。 3) 检查 D1 `carts` 表。
- 预期结果：HTTP 200，body `success=true`、`items=[]`、`version=0`；`Set-Cookie` 含 `pepmake_cart=<64位小写hex>`、`Max-Age=2592000`、`HttpOnly`、`SameSite=Lax`，https 请求另含 `Secure`；`carts` 新增 1 行且 `session_id` 等于该 token 的 SHA-256 小写 hex。
- 自动化建议：playwright 首次导航后读 cookie 正则 `/^[a-f0-9]{64}$/`；SQL 断言 `SELECT version FROM carts WHERE session_id=?` 为 0。

### CART-002 携带既有 cookie 不新建会话
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/cart/index.js、functions/_utils/cart-session.js
- 前置条件：已存在合法 cookie 与对应 `carts` 行（version=3，含 1 条 item）。
- 步骤：1) 带 cookie 请求 `GET /api/cart`。 2) 统计 `carts` 行数。
- 预期结果：200，`version=3`，items 长度 1；响应不下发新的 `pepmake_cart` 值；`carts` 总行数不增加。
- 自动化建议：两次 GET 后比较 cookie 值；SQL `COUNT(*)` 前后相等。

### CART-003 非法 cookie token 触发重建
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/cart-session.js
- 前置条件：手工把 `pepmake_cart` 置为 `abc123`（非 64 位 hex）。
- 步骤：1) 带该 cookie 请求 `GET /api/cart`。 2) 读取新 cookie。
- 预期结果：200；响应下发新的 64 位 hex token，走 `isNew=true` 分支（新 `carts` 行 version=0）；旧 `carts` 行不被修改。
- 自动化建议：断言 cookie 值变化且匹配 `/^[a-f0-9]{64}$/`。

### CART-004 PATCH 新增商品并递增版本
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/cart/sync.js、functions/_utils/cart.js
- 前置条件：空车，`version=0`。
- 步骤：1) `PATCH /api/cart/sync`，body `{"items":[{"specId":<valid>,"qty":2}],"version":0}`。 2) 再次 `GET /api/cart`。
- 预期结果：200 `{success:true, cart:{...}}`；`cart.version=1`；items 含该 spec、`qty=2`、`unitWeight`（无库值时 0.12）、`price` 与 `product_specs.unit_price` 一致；`cart_items` 存在 `(session_id, spec_id, 2)` 行。
- 自动化建议：curl + SQL 断言 `SELECT quantity FROM cart_items WHERE cart_session_id=? AND spec_id=?`。

### CART-005 版本冲突返回 409 与服务端快照
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/api/cart/sync.js、functions/_utils/cart.js
- 前置条件：客户端持有 version=1，服务端已被另一标签页写到 version=2。
- 步骤：1) 用 `version:1` 提交 PATCH。 2) 检查状态码与 body。
- 预期结果：HTTP 409；body `{success:false,error:"VERSION_CONFLICT",serverItems:[...],serverVersion:2}`；数据库 items 保持服务端内容，不被覆盖。
- 自动化建议：并发两次 PATCH，断言后者 409 且 `serverVersion` 等于前者结果版本。

### CART-006 缺省 version 的行为
- 优先级：P2
- 类型：边界
- 涉及代码：functions/_utils/cart.js
- 前置条件：已有 version=1 的购物车。
- 步骤：1) PATCH 时不传 `version`。 2) 观察返回与 `carts.version`。
- 预期结果：实现为「无版本条件写入」或返回 400/409 之一；无论哪种，写入后 `carts.version` 单调递增且不回落，items 不出现重复 spec 行。待确认：具体分支需以部署环境实测为准。
- 自动化建议：断言 `version_after >= version_before`，并 `SELECT COUNT(*) ... GROUP BY spec_id` 全为 1。

### CART-007 items 非数组返回 400
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/cart/sync.js
- 前置条件：合法会话。
- 步骤：1) PATCH body `{"items":"oops"}`。 2) 记录响应。
- 预期结果：HTTP 400，`error="items array is required."`；`carts.updated_at` 不变。
- 自动化建议：curl 断言状态码与错误字符串。

### CART-008 数量 0 与 1000 被拒
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/cart.js（validateCartItems）、sql/schema.sql cart_items CHECK
- 前置条件：合法 spec。
- 步骤：1) PATCH `qty:0`。 2) PATCH `qty:1000`。 3) PATCH `qty:999`。
- 预期结果：前两次 400，文案含 `Cart quantity must be between 1 and 999.`；第三次 200 且 `cart_items.quantity=999`（同时满足表 CHECK `quantity BETWEEN 1 AND 999`）。
- 自动化建议：三组参数化 curl；SQL 断言最终 quantity。

### CART-009 超过 50 行商品被拒
- 优先级：P2
- 类型：边界
- 涉及代码：functions/_utils/cart.js
- 前置条件：准备 51 个不同 `spec_id`。
- 步骤：1) PATCH 51 条 items。 2) PATCH 50 条 items。
- 预期结果：51 条时 400，文案含 `Cart must contain no more than 50 items.`；50 条时 200 且 `cart_items` 行数 50。
- 自动化建议：脚本生成 spec 列表；断言 `COUNT(*)`。

### CART-010 同一 spec 合并后超 999 被拒
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/cart.js
- 前置条件：购物车已有 spec A 数量 600。
- 步骤：1) PATCH 提交两条相同 spec A，数量各 300。 2) 再提交两条各 200。
- 预期结果：第一次 400（`Combined item quantity exceeds 999.`）；第二次 200，合并为 400。
- 自动化建议：SQL 断言 `quantity=400`。

### CART-011 不存在的 spec 返回不可用
- 优先级：P1
- 类型：异常
- 涉及代码：functions/_utils/cart.js
- 前置条件：已知 `spec_id=999999` 不存在。
- 步骤：1) PATCH `{"items":[{"specId":999999,"qty":1}],"version":<current>}`。
- 预期结果：HTTP 400（或 409 冲突语义），error 含 `A cart item is no longer available.`；购物车不被部分写入（该 session 行数不变）。
- 自动化建议：SQL 断言该 session 行数前后相等。

### CART-012 体积超 32000 字节返回 413
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/cart/sync.js
- 前置条件：合法会话。
- 步骤：1) 构造 `Content-Length > 32000` 的 body（例如塞入超长字段）。 2) 发送 PATCH。
- 预期结果：HTTP 413，`error="Cart payload is too large."`；无数据库写入。
- 自动化建议：curl `--data-binary @big.json`，断言 413。

### CART-013 写限流 429（IP 与 session 双维度）
- 优先级：P1
- 类型：性能
- 涉及代码：functions/api/cart/sync.js、functions/_utils/rate-limit.js
- 前置条件：固定测试 IP；准备合法 body。
- 步骤：1) 60 秒内以同一 IP 连续 PATCH 61 次。 2) 换 session 但仍同 IP 再试。 3) 同 session 换 IP 连续发 81 次。
- 预期结果：第 61 次起 429 `Too many cart updates. Please wait a moment.`；换 session 仍 429；session 维度阈值 80/60s 生效（第 81 次触发 429）。
- 自动化建议：脚本按 `CF-Connecting-IP` 头注入；统计 429 首次出现序号。

### CART-014 已废弃端点固定 410
- 优先级：P2
- 类型：异常
- 涉及代码：functions/api/cart/[sessionId].js、functions/api/cart/lookup-by-email.js
- 前置条件：任意会话。
- 步骤：1) `GET /api/cart/abc123`。 2) `GET /api/cart/lookup-by-email?email=a@b.com`。 3) `GET /api/cart?email=a@b.com`。
- 预期结果：前两者 HTTP 410，文案分别为 `This cart endpoint has been replaced by /api/cart.` 与 `Email cart lookup requires a verified recovery link.`；第 3 步忽略 email 参数，按 cookie 返回本会话购物车，响应不含他人商品或邮箱。
- 自动化建议：curl 断言 410 与字符串；断言 JSON 中不含 `a@b.com`。

### CART-015 遗留会话迁移（X-Legacy-Cart-Session）
- 优先级：P2
- 类型：数据一致性
- 涉及代码：functions/_utils/cart.js（initializeCart）、functions/_utils/cart-session.js
- 前置条件：准备 `orders.session_id = legacyId`、`abandoned_checkouts.cart_session_id = legacyId`；新会话首次 GET 带 `X-Legacy-Cart-Session: legacyId`（16–100 位 `[A-Za-z0-9-]`）。
- 步骤：1) 首次 GET /api/cart。 2) 查询 `orders`、`abandoned_checkouts`、`cart_aliases`、`carts`。
- 预期结果：新 `carts` 行写入旧 `items_json` 与 `linked_partner_id`；`orders.session_id` 与 `abandoned_checkouts.cart_session_id` 更新为新 session_id；`cart_aliases` 新增记录；重复请求不产生重复别名（主键 email+session_id）。
- 自动化建议：SQL 前后对比；第二次请求后断言 `cart_aliases` 行数不变。

### CART-016 外链分销绑定（cart/link）
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/cart/link.js
- 前置条件：`partners` 存在 active 伙伴；持有其 JWT（由 `/api/partner/login` 或旧签发接口获得）。
- 步骤：1) 无 Authorization POST `/api/cart/link`。 2) 带 `Bearer <partner token>` POST。 3) 用游客/过期 token 再试。 4) 带 `Origin: https://evil.example` 请求。
- 预期结果：第 1 步 401 `Authentication required.`；第 2 步 200 `{success:true, linkedPartnerId:<id>}` 且 `carts.linked_partner_id` 更新；第 3 步 401 `Invalid or expired token.`；第 4 步 403。缺 `JWT_SECRET` 时 503 `Authentication is not configured.`。
- 自动化建议：四种请求分别断言状态码，并 SQL 断言 `linked_partner_id` 仅在成功请求后变化。

---

## 2. 结账提交（CHK）

行为说明：`POST /api/checkout/submit` 进入 `processCheckout`：非 renew 请求按 `CF-Connecting-IP` 限流 8 次/600 秒；`checkoutAttemptId` 必须匹配 `/^[A-Fa-f0-9-]{16,64}$/`；字段校验顺序固定 name→email→phone→country→address→postal，任一失败 400 且不落单。按 `checkout_attempt_id + session_id` 幂等：已 Paid 或已有 pay_link 的 Pending 单直接回放原响应。空车 400 `Cart is empty.`。运费由 `quoteShipping` 计算，无法报价时 409 手动报价文案。`paymentMethod` 服务端硬编码 `OxaPay`。落单后 `final_total = max(0, subtotal + shipping - credit)`；为 0 时直接置 Paid/Confirmed 并写 `payment_attempts(provider=StoreCredit, amount_cents=0)`。

### CHK-001 正常提交生成 Pending 订单与支付链接
- 优先级：P0
- 类型：功能
- 涉及代码：functions/_utils/checkout-service.js、functions/api/checkout/submit.js
- 前置条件：购物车 2 件合计 $100、重量 0.6kg；`OXAPAY_MERCHANT_KEY` 已配置；目的国 US。
- 步骤：1) POST `/api/checkout/submit`，body 含 name/email/phone/shippingCountry=US/shippingAddress/postalCode、`checkoutAttemptId`（32 位 hex）、`paymentMethod:"PayPal"`。 2) 查询 `orders`/`order_items`/`payment_attempts`。
- 预期结果：200，`success=true`，`orderNumber` 匹配 `/^PM-[A-F0-9]{12}$/`，`paymentStatus="Pending"`，`orderStatus="Pending"`，`payLink` 非空；`orders.payment_method`（若存在该列）或等效字段为 `OxaPay`；`order_items` 2 行且单价与购物车快照一致；`payment_attempts` 1 行、`status="Pending"`、`amount_cents = round(final_total*100)`。
- 自动化建议：curl + SQL 断言；`payLink` 断言 `^https://`。

### CHK-002 结账限流 8 次/600 秒
- 优先级：P1
- 类型：性能
- 涉及代码：functions/_utils/checkout-service.js、functions/_utils/rate-limit.js
- 前置条件：固定 `CF-Connecting-IP`；每次使用新的 `checkoutAttemptId`（避免幂等短路）。
- 步骤：1) 连续提交 8 次。 2) 第 9 次提交。
- 预期结果：前 8 次进入业务逻辑；第 9 次 429，`error="Too many checkout attempts. Please wait a few minutes and try again."`，且不产生新订单。
- 自动化建议：脚本记录状态码序列；SQL 断言订单增量 ≤ 8。

### CHK-003 checkoutAttemptId 格式校验
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：合法购物车与字段。
- 步骤：1) 传 `"abc"`。 2) 传 65 位 hex。 3) 传含 `G-Z` 的串。 4) 传 16 位纯 hex。
- 预期结果：前三次 400 `Invalid checkout attempt.` 且不落单；第四次通过校验继续流程。
- 自动化建议：参数化 curl；SQL 断言无效请求未新增 orders。

### CHK-004 幂等重放返回同一订单与同一 payLink
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：CHK-001 已生成 Pending 单，记录 `checkoutAttemptId`。
- 步骤：1) 同一 session + 同一 `checkoutAttemptId` 再次 POST。 2) 对比两次响应与 `orders` 行数。
- 预期结果：第二次 200 且 `orderNumber`、`payLink`、`finalTotal` 与第一次一致；`orders` 不新增；`payment_attempts` 不新增。
- 自动化建议：断言两次 body 关键字段相等 + `COUNT(*)` 不变。

### CHK-005 空购物车 400
- 优先级：P0
- 类型：异常
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：新会话，`cart_items` 为空。
- 步骤：1) 提交字段全部合法的 body。
- 预期结果：HTTP 400，`error="Cart is empty."`；`orders` 无新行；未调用 OxaPay。
- 自动化建议：curl 断言；vitest mock fetch 计数为 0。

### CHK-006 字段校验顺序 name→email→phone→country→address→postal
- 优先级：P1
- 类型：异常
- 涉及代码：functions/_utils/checkout-service.js、functions/_utils/validation.js
- 前置条件：合法购物车。
- 步骤：1) 同时把 name 与 email 置空提交。 2) 仅 email 空。 3) 仅 postalCode 为空串。
- 预期结果：第 1 步错误文案指向 name（证明 name 先校验）；第 2 步指向 email；第 3 步指向 postal；三次均 400 且无订单写入。
- 自动化建议：参数化断言 `error` 归属；SQL 断言 orders 数不变。

### CHK-007 各字段长度/格式边界
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/validation.js
- 前置条件：其余字段合法。
- 步骤：1) name 长度 151。 2) email 255 字符。 3) phone `+1 555 010 2030`。 4) phone `12345`。 5) country `USA`。 6) address 301 字符。 7) postal `AB`。
- 预期结果：1/2/4/5/6/7 返回 400；3 通过（符合 `/^\+?[\d\s().-]{7,20}$/`）。通过项继续进入运费/落单阶段。
- 自动化建议：逐个参数化，断言 400 集合与 200 集合。

### CHK-008 电话字符集与非数字长度
- 优先级：P2
- 类型：边界
- 涉及代码：functions/_utils/validation.js
- 前置条件：合法购物车。
- 步骤：1) `+86 (10) 8888-6666`。 2) `+1.555.010.2030`。 3) `123456789012345678901`（21 位）。
- 预期结果：1、2 通过；3 返回 400（超过 20 位字符上限）。
- 自动化建议：断言状态码；SQL 断言 `orders.customer_phone` 保存原样字符串。

### CHK-009 国家代码两位约束
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/validation.js
- 前置条件：合法购物车。
- 步骤：1) `shippingCountry:"us"`。 2) `"U1"`。 3) `"OTHER"`。
- 预期结果：1 通过并按 `US` 处理（若实现要求大写则 400，待确认）；2 返回 400；3 命中手动报价分支（见 CHK-011）。
- 自动化建议：断言 `orders.shipping_country` 实际值；对待确认项记录实测结果。

### CHK-010 地址与邮编清洗
- 优先级：P2
- 类型：边界
- 涉及代码：functions/_utils/validation.js（sanitizeString）
- 前置条件：合法购物车。
- 步骤：1) address 含 `<script>`。 2) postalCode `sw1a 1aa`。 3) name 含 `{}`。
- 预期结果：含 `< > { }` 的输入被拒或清洗后落库（待确认具体策略）；`postal_code` 入库为大写 `SW1A 1AA`；数据库中不出现可执行标签。
- 自动化建议：SQL 断言 postal 值；断言 `orders.shipping_address NOT LIKE "%<%"`。

### CHK-011 手动报价目的国返回 409
- 优先级：P0
- 类型：异常
- 涉及代码：functions/_utils/shipping.js、functions/_utils/checkout-service.js
- 前置条件：目的国在 `shipping_rate_cards` 无可用规则（如 `OTHER`）。
- 步骤：1) 提交合法字段，country=OTHER。 2) 查询订单表。
- 预期结果：HTTP 409，`error="Shipping to this destination needs a manual quote. Contact us and we will confirm the freight before payment."`；`orders` 无新行；前端展示联系入口而非支付按钮。
- 自动化建议：curl 断言 409 与文案；playwright 断言出现 WhatsApp/Telegram 联系按钮。

### CHK-012 运费按重量与报价卡计算并写入订单
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/shipping/rates.js、functions/_utils/shipping.js、functions/_utils/checkout-service.js
- 前置条件：US 规则 base_weight=0.5、extra_weight_unit=0.5 且价格已知；购物车总重 1.2kg。
- 步骤：1) `GET /api/shipping/rates?country=US&subtotal=100&weight=1.2`。 2) 用返回的 `options[i].cardKey` 提交订单。 3) 查订单。
- 预期结果：rates 返回 `shippingFee` 与 `options` 多档，每档含 `cardKey/carrierName/serviceName/shippingFee/currency="USD"`；订单 `shipping_fee` 等于所选档 `shippingFee`，订单记录的 quote 卡 key 等于所选 `cardKey`。
- 自动化建议：先调 rates 断言算式（首重+续重向上取整单位），再断言订单金额一致。

### CHK-013 指定 shippingService 选中对应档位
- 优先级：P1
- 类型：功能
- 涉及代码：functions/_utils/checkout-service.js、src/lib/shippingSelection.js
- 前置条件：目的国至少 2 档可选，记录第二档 `cardKey`。
- 步骤：1) 提交 `shippingService=<第二档 cardKey>`。 2) 对比 `shippingFee`。
- 预期结果：订单运费等于第二档价格（不等于第一档）；响应 `shippingCardKey` 等于该 key；`shippingService` 文案为 `carrier_name · channel_name`（两者同名时仅 channel）。
- 自动化建议：断言与 rates 接口同档位数值相等。

### CHK-014 折扣后运费与最终金额一致
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：购物车 $200，使用 10% 折扣码，运费 $30。
- 步骤：1) 提交订单。 2) 手工计算 `expected = 200*0.9 + 30`。
- 预期结果：`subtotal=180.00`、`discount_amount=20.00`、`final_total=210.00`，误差 0；`order_items.unit_price` 仍为原价（折扣只体现在 `discount_amount`）。
- 自动化建议：SQL 断言三项；vitest 单测 `discountCents=round(base*rate)`。

### CHK-015 总重量计算保留两位
- 优先级：P2
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js、functions/_utils/cart.js
- 前置条件：items 中一件 0.123kg×3、一件无 unit_weight（默认 0.12）×1。
- 步骤：1) 提交订单。 2) 读 `orders.total_weight`。
- 预期结果：`total_weight` 为 `Σ(unit_weight*qty)` 保留 2 位（0.369+0.12=0.49）；缺省行按 0.12 计。
- 自动化建议：SQL 断言精确到 0.01。

### CHK-016 运费不参与折扣与佣金
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：折扣码 10%，运费 $30。
- 步骤：1) 提交订单。 2) 检查 `subtotal`、`shipping_fee`、`partner_commission_amount`。
- 预期结果：折扣只作用于商品小计；佣金 `= round(折后小计*commissionRate)`，不含运费。
- 自动化建议：SQL 断言 `partner_commission_amount = round(subtotal*rate,2)`。

### CHK-017 支付会话创建失败保留订单并返回 502
- 优先级：P0
- 类型：异常
- 涉及代码：functions/_utils/checkout-service.js、functions/_utils/oxapay.js
- 前置条件：`OXAPAY_MERCHANT_KEY` 置空，或 mock OxaPay 返回 `result!==100`。
- 步骤：1) 提交合法订单。 2) 读响应与 DB。
- 预期结果：HTTP 502，body `{success:false, orderSaved:true, orderNumber, finalTotal, error:"Unable to create the payment session."}`；订单存在且 `payment_status="Pending"`；`order_cart_merges` 写入映射；触发 staff 告警邮件。
- 自动化建议：mock fetch；断言 `orderSaved===true` 且该单随后可通过 pay-link 重试。

### CHK-018 0 元订单直接确认
- 优先级：P0
- 类型：功能
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：购物车 $100，伙伴可用 credit ≥ $100，无折扣码。
- 步骤：1) 带 partner session 提交 `useCredit:true`。 2) 查 `orders`/`payment_attempts`/`cart_items`。
- 预期结果：200，`finalTotal=0`、`paymentStatus="Paid"`、`orderStatus="Confirmed"`、`confirmed_at` 非空、无 `payLink`；`payment_attempts` 有 `provider="StoreCredit"`、`amount_cents=0`、`status="Paid"` 行；该 session 购物车清空。
- 自动化建议：SQL 断言四字段 + `cart_items` 为空。

### CHK-019 订单号生成与兼容旧格式
- 优先级：P1
- 类型：功能
- 涉及代码：functions/_utils/order-number.js、functions/_utils/checkout-service.js
- 前置条件：无历史 Pending 单。
- 步骤：1) 连续下两单（不同 session）。 2) 校验格式。 3) 单测 `normalizeOrderNumber("  pm-abcd1234 ")`。
- 预期结果：两单号均匹配 `/^PM-[A-F0-9]{12}$/` 且互不相同；旧格式 `PM-XXXXXXXX-XXX` 仍被 `isValidOrderNumber` 接受；normalize 结果 `PM-ABCD1234`。
- 自动化建议：正则 + 唯一索引冲突检查；vitest 单测。

### CHK-020 renew 复用同一订单号并重建明细
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js、functions/api/checkout/renew.js
- 前置条件：该 session 已有 Pending 单 `PM-XXXX`。
- 步骤：1) 修改地址后 POST `/api/checkout/renew`，body 含 `orderId=PM-XXXX`。 2) 查 `orders` 与 `order_items`。
- 预期结果：200；订单号仍为 `PM-XXXX`（不新建单号）；`order_items` 旧行被删除后重建，无重复行；`updated_at` 变化；仍为 Pending。
- 自动化建议：SQL 断言 `COUNT(order_items)=items 数` 且 `order_number` 不变。

### CHK-021 renew 传入非本会话订单号 409
- 优先级：P1
- 类型：权限
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：订单 `PM-OTHER` 属于另一 session。
- 步骤：1) 调用 renew 传 `orderId=PM-OTHER`。
- 预期结果：HTTP 409 `Pending order not found for this cart.`；目标订单字段不变。
- 自动化建议：SQL 前后 diff 为空。

### CHK-022 renew 订单号格式非法 / body 非 JSON
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/checkout/renew.js
- 前置条件：合法购物车。
- 步骤：1) `orderId="12345"`。 2) 发送非 JSON body。
- 预期结果：1 返回 400 `Invalid order ID.`；2 返回 400 `Invalid request body.`。
- 自动化建议：curl 两种请求。

### CHK-023 跨域 Origin 被拒 403
- 优先级：P0
- 类型：权限
- 涉及代码：functions/_utils/cart-session.js（isSameOriginRequest）、各 checkout 端点
- 前置条件：合法 body。
- 步骤：1) 对 `/api/checkout/submit`、`/api/checkout/decline`、`/api/checkout/upload-proof` 分别带 `Origin: https://evil.example` 请求。 2) 不带 Origin 请求。
- 预期结果：带外域 Origin 全部 403；不带 Origin（同源/服务端调用）通过。
- 自动化建议：参数化 curl，断言 403 集合。

### CHK-024 5xx 兜底不泄露堆栈
- 优先级：P2
- 类型：异常
- 涉及代码：functions/_utils/checkout-service.js、functions/_utils/response.js
- 前置条件：mock `env.DB.prepare` 抛错。
- 步骤：1) 提交订单。 2) 检查响应 body。
- 预期结果：HTTP 500，`error="An unexpected error occurred. Please try again."`；响应不含堆栈、SQL 或表名；服务端日志有 `[CHECKOUT]` 记录。
- 自动化建议：vitest 断言 body 不含 `SQLITE`/` at `；捕获 console.error。

### CHK-025 前端提交前必须接受 RUO 声明
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：购物车非空、地址填写完整。
- 步骤：1) 不勾选 Research Use Only 复选框点击 Continue。 2) 勾选后再点。
- 预期结果：第 1 步阻止提交并提示 `You must accept the Research Use Only agreement before submitting!`，无网络请求；第 2 步弹出加密支付确认（crypto prompt）。
- 自动化建议：playwright 监听 submit 请求计数，第一步为 0。

### CHK-026 提交前价格刷新，变价则中止
- 优先级：P0
- 类型：数据一致性
- 涉及代码：src/pages/Checkout.jsx（refreshCartPrices）
- 前置条件：打开结账页后，后台把某 spec 的 `unit_price` 改高。
- 步骤：1) 点击 Continue 触发 `/api/products?price_check=...` 刷新。 2) 观察行为。
- 预期结果：检测到变更后不弹加密确认、不创建订单，并提示价格已更新/回购物车；`/api/checkout/submit` 未被调用。
- 自动化建议：playwright route mock 改价响应；断言 submit 请求数 0。

## 3. 优惠码 / 推荐码 / store credit（PROMO）

行为说明：`GET /api/checkout/validate-code?code=` 先按 `partner_codes.campaign_code` 命中（要求伙伴 `status="active"`，`validity_type="time-bound"` 时 `valid_until` 未过期且 `usage_limit` 未用满），否则回落到 `partners.main_code`。折扣与佣金默认取 `site_config.DEFAULT_DISCOUNT_RATE=0.10`、`DEFAULT_COMMISSION_RATE=0.05`，任何费率经 `clampRate` 封顶 `MAX_RATE=0.20`。命中但伙伴邮箱或电话与买家一致时判定自推荐，折扣与佣金同时置 0、订单 `self_referral_blocked=1`。store credit 与任何折扣互斥（`creditGuard`），且必须由 `Bearer psk_` 伙伴会话发起。

### PROMO-001 子码校验成功返回费率
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/validate-code.js
- 前置条件：`partner_codes` 存在 `campaign_code="ACME-SAVE10"`、`customer_discount_rate=0.10`、`partner_commission_rate=0.05`、伙伴 `status="active"`。
- 步骤：1) `GET /api/checkout/validate-code?code=ACME-SAVE10`。
- 预期结果：200 `{success:true, valid:true, campaignCode:"ACME-SAVE10", mainCode, partnerId, partnerName, discountRate:0.1, commissionRate:0.05}`；不自动套用主码费率。
- 自动化建议：curl 断言 JSON 字段；SQL 断言 `discountRate` 等于库中 `customer_discount_rate`。

### PROMO-002 主码兜底命中
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/validate-code.js
- 前置条件：`partners.main_code="ACME"`、active；无同名 campaign。
- 步骤：1) `GET /api/checkout/validate-code?code=acme`（小写）。 2) 观察折扣。
- 预期结果：200；`valid=true`、`mainCode="ACME"`；`discountRate`、`commissionRate` 取 site_config 默认值（0.10 / 0.05），非用户输入。
- 自动化建议：断言大小写归一与默认费率。

### PROMO-003 缺 code 与格式非法
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/checkout/validate-code.js、functions/_utils/partner-rules.js（sanitizePromoCode）
- 前置条件：无。
- 步骤：1) 不带 `code` 请求。 2) `code="A"`（1 位）。 3) `code="AB@C"`。 4) `code="  ab-12  "`。
- 预期结果：1 返回 400 `No code provided.`；2 返回 400（长度 < 2）；3 清洗为非 `[A-Z0-9-]` 后按非法/不存在处理（400 或 404，待确认）；4 清洗为 `AB-12` 后进入查询。
- 自动化建议：参数化断言；对 4 断言查询中的 code 已大写去空格。

### PROMO-004 不存在的码返回 404
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/checkout/validate-code.js
- 前置条件：`ZZZ-NOPE` 不存在于两张表。
- 步骤：1) `GET /api/checkout/validate-code?code=ZZZ-NOPE`。
- 预期结果：HTTP 404，`error="Invalid promo code."`；body 不含任何伙伴 id/名称。
- 自动化建议：curl 断言 404 与文案。

### PROMO-005 子码存在但伙伴非 active
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/validate-code.js
- 前置条件：子码 `ACME-X` 的伙伴 `status="pending"`。
- 步骤：1) 校验 `ACME-X`。 2) 校验该伙伴 `main_code`。
- 预期结果：两次均 400 `Invalid promo code.`；不会回落到默认费率。
- 自动化建议：SQL 断言请求后订单未生成；断言无 200。

### PROMO-006 过期与用尽子码被拒
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/checkout/validate-code.js
- 前置条件：码 A `valid_until` 为昨天；码 B `usage_limit=3`、`usage_count=3`。
- 步骤：1) 校验 A。 2) 校验 B。 3) 校验 `usage_count=2/usage_limit=3` 的码 C。
- 预期结果：A、B 均 400 `Invalid promo code.`；C 通过并返回折扣。
- 自动化建议：SQL 造数后参数化断言。

### PROMO-007 校验限流 20 次/60 秒
- 优先级：P2
- 类型：性能
- 涉及代码：functions/api/checkout/validate-code.js、functions/_utils/rate-limit.js
- 前置条件：固定 IP。
- 步骤：1) 连续 21 次校验同一有效码。
- 预期结果：前 20 次 200；第 21 次 429 `Too many requests. Please try again later.`。
- 自动化建议：脚本统计首个 429 序号为 21。

### PROMO-008 邮箱自推荐被阻断
- 优先级：P0
- 类型：异常
- 涉及代码：functions/_utils/partner-rules.js、functions/_utils/checkout-service.js
- 前置条件：伙伴 `email="Owner@Acme.com"`；下单邮箱 `owner@acme.com`；使用该伙伴码。
- 步骤：1) 提交订单。 2) 查 `orders` 相关列。 3) 查 `partner_codes.usage_count`。
- 预期结果：200（订单正常创建）；`discount_amount=0`、`partner_commission_amount=0`、`partner_discount_rate=0`、`partner_commission_rate=0`、`self_referral_blocked=1`；响应 `isSelfReferral=true`、`promoBlocked="self_referral:email"`；`usage_count` 不变。
- 自动化建议：SQL 断言五列；断言响应布尔与字符串。

### PROMO-009 电话自推荐（忽略非数字字符）
- 优先级：P1
- 类型：异常
- 涉及代码：functions/_utils/partner-rules.js
- 前置条件：伙伴电话 `+1 (555) 010-2030`；下单电话 `15550102030`。
- 步骤：1) 提交订单。 2) 读 `self_referral_blocked`。
- 预期结果：`self_referral_blocked=1`、佣金与折扣为 0；`promoBlocked="self_referral:phone"`。
- 自动化建议：vitest 单测 `selfReferralReason` + 集成 SQL 断言。

### PROMO-010 非自推荐保留费率并写快照
- 优先级：P0
- 类型：功能
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：伙伴与买家邮箱/电话均不同；码费率 10%/5%。
- 步骤：1) 提交订单。 2) 读订单列。
- 预期结果：`discount_amount=round(subtotal*0.10)`、`partner_discount_rate=0.10`、`partner_commission_rate=0.05`、`partner_commission_amount=round(折后小计*0.05)`、`self_referral_blocked=0`、`referrer_code=<campaign_code>`、`partner_id` 非空。
- 自动化建议：SQL 断言数值精确到分。

### PROMO-011 费率封顶 20%
- 优先级：P1
- 类型：边界
- 涉及代码：functions/_utils/partner-rules.js（clampRate）
- 前置条件：DB 中某码 `customer_discount_rate=0.9`（绕过接口直改）。
- 步骤：1) 用该码下单。 2) 读 `partner_discount_rate`。
- 预期结果：实际折扣率为 0.2（封顶）；`discount_amount=round(subtotal*0.2)`。
- 自动化建议：vitest `clampRate(0.9)===0.2`；集成断言落库值。

### PROMO-012 credit 与 promo 互斥返回 400
- 优先级：P0
- 类型：异常
- 涉及代码：functions/_utils/partner-rules.js（creditGuard）、functions/_utils/checkout-service.js
- 前置条件：持有有效 `psk_` 会话与可用额度；请求同时带 `promoCode`。
- 步骤：1) 提交 `useCredit:true` + `promoCode="ACME-SAVE10"`。 2) 再提交 `useCredit:true` 且带了伙伴折扣 `discountRate>0` 的推荐码。
- 预期结果：两次均 400 `Store credit can only be applied to a full-price order. Remove the promo code or referral link and try again.`；不落单、不扣减额度。
- 自动化建议：curl 断言；SQL 断言 `partner_deductions` 无新增。

### PROMO-013 使用 credit 必须伙伴会话
- 优先级：P0
- 类型：权限
- 涉及代码：functions/_utils/checkout-service.js（authenticatePartnerSession）
- 前置条件：无 Bearer 或 Bearer 为过期 `psk_` token。
- 步骤：1) 不带 Authorization 提交 `useCredit:true`。 2) 带过期 token 提交。
- 预期结果：两次均 401 `Partner authentication is required to use credit.`；订单 `credit_offset=0`（若已创建则不套用 credit）。
- 自动化建议：断言 401 与文案；SQL 断言 `credit_offset` 为 0。

### PROMO-014 申请额度超过可用余额时按余额抵扣
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：伙伴可用额度 $30（Paid 订单佣金合计 $80，已扣 $50）；购物车折后小计 $100，运费 $20。
- 步骤：1) 提交 `useCredit:true`。 2) 读 `orders.credit_offset`、`final_total`、`partner_deductions`。
- 预期结果：`credit_offset=30.00`、`final_total=90.00`；`partner_deductions` 新增 1 行 `amount=30.00`、`method="Store Credit Offset"`、`status="Applied"`、`order_id=<订单号>`。
- 自动化建议：SQL 断言三表数值；断言 `amount <=` 计算余额。

### PROMO-015 credit 不抵扣运费
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：可用额度 $500，商品 $100，运费 $25。
- 步骤：1) 提交 `useCredit:true`。
- 预期结果：`credit_offset` 最多 100.00（不含运费）；`final_total=25.00`；`payment_attempts.amount_cents=2500`。
- 自动化建议：断言 credit 上限等于 subtotal 而非 final。

### PROMO-016 同一订单重复抵扣幂等（ON CONFLICT）
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js、sql/schema.sql partner_deductions
- 前置条件：同一 `order_id` 已存在 `partner_deductions` 行。
- 步骤：1) 对同一订单再次提交 `useCredit:true`。 2) 统计该单扣减行数。
- 预期结果：`partner_deductions` 仍为 1 行（按 `partner_id,order_id` 冲突更新 amount），不产生重复扣减；可用余额只减少一次。
- 自动化建议：SQL `COUNT(*)` 与 `SUM(amount)` 断言。

### PROMO-017 可用余额计算口径
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js、functions/api/partner/dashboard.js
- 前置条件：Paid 订单佣金合计 $100.00，另有 Pending 订单佣金 $50；`partner_deductions` 合计 $30。
- 步骤：1) 读取可用额度（接口或结账）。 2) 与 dashboard `availableBalance` 对比。
- 预期结果：两者一致为 `70.00`；Pending 订单佣金不计入；结果下限为 0，不出现负数。
- 自动化建议：SQL 独立计算并断言两接口数值相等。

### PROMO-018 佣金基数为折后小计
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js
- 前置条件：小计 $200，折扣 10%，运费 $20，佣金率 5%。
- 步骤：1) 提交订单。 2) 计算 `round(180*0.05)=9.00`。
- 预期结果：`partner_commission_amount=9.00`；不等于 `round(200*0.05)=10`，也不含运费。
- 自动化建议：断言精确值。

### PROMO-019 usage_count 只在支付成功时 +1
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/payment-settlement.js、tests/partner-wiring.test.mjs
- 前置条件：新子码 `usage_count=0`。
- 步骤：1) 提交订单（未支付）。 2) 查 `usage_count`。 3) webhook 结算 Paid 后复查。
- 预期结果：下单后仍为 0；结算 Paid 后为 1；重复 webhook 不重复自增（幂等事件被忽略）。
- 自动化建议：SQL 三次读取；断言第二次结算后仍为 1。

### PROMO-020 后台修改默认费率后新订单跟随
- 优先级：P2
- 类型：数据一致性
- 涉及代码：functions/_utils/checkout-service.js、site_config
- 前置条件：`site_config` 中 `DEFAULT_DISCOUNT_RATE=0.12`、`DEFAULT_COMMISSION_RATE=0.03`。
- 步骤：1) 用主码下单。 2) 读快照列。
- 预期结果：`partner_discount_rate=0.12`、`partner_commission_rate=0.03`；历史订单快照不被改写。
- 自动化建议：SQL 断言新旧订单快照不同。

---

## 4. 支付回调与结算（PAY）

行为说明：`POST /api/checkout/webhook` 用 `hmac` 或 `x-oxapay-signature` 头做 HMAC-SHA512，密钥优先 `OXAPAY_MERCHANT_KEY`、其次 `OXAPAY_WEBHOOK_SECRET`，两者皆空返回 503，签名缺失/不匹配返回 401。payload 支持 JSON 与表单，`data` 包裹自动展开；缺 `orderId` 时用 `trackId` 反查 `payment_attempts`。结算以 `event_key = trackId:status:amountCents` 唯一约束做幂等；金额容差 `UNDERPAID_TOLERANCE_CENTS=50`。所有请求（含被拒绝的）都写 `payment_webhook_debug`，body 截断 1500 字符。

### PAY-001 缺少签名头 401
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：已配置 `OXAPAY_MERCHANT_KEY`。
- 步骤：1) POST 合法 JSON，不带签名头。
- 预期结果：401 `Missing webhook signature.`；订单状态不变；`payment_webhook_debug` 新增该请求记录。
- 自动化建议：curl 断言 401 与文案；SQL 断言 debug 行数 +1。

### PAY-002 签名不匹配 401
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：已知密钥。
- 步骤：1) 用错误密钥计算 HMAC-SHA512 放入 `hmac` 头。 2) 再用正确签名但篡改 body。
- 预期结果：两次均 401 `Invalid webhook signature.`；订单与 `payment_attempts` 不变。
- 自动化建议：脚本计算两种签名；SQL 前后 diff。

### PAY-003 未配置密钥 503
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：`OXAPAY_MERCHANT_KEY` 与 `OXAPAY_WEBHOOK_SECRET` 均为空。
- 步骤：1) POST 任意 body。
- 预期结果：503 `Webhook is not configured.`；无任何业务表写入。
- 自动化建议：wrangler 环境变量覆盖后 curl。

### PAY-004 正确签名 + paid 结算为 Confirmed
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/webhook.js、functions/_utils/payment-settlement.js
- 前置条件：存在 Pending 订单与 `payment_attempts(track_id=T1, amount_cents=21000, status="Pending")`。
- 步骤：1) 发送 `status="paid"`、`amount=210`、`currency="USD"`、`trackId=T1`，签名正确。 2) 查三表。
- 预期结果：200 `ok`；`orders.payment_status="Paid"`、`order_status="Confirmed"`、`confirmed_at` 非空、`payment_id="T1"`；attempt 变 `Paid`；`payment_webhook_events` 新增 1 行；购物车清空；发送收款邮件主题 `[PEPMAKE] Payment Confirmed - Order <号>`。
- 自动化建议：curl + SQL 断言；mock email 断言主题。

### PAY-005 表单与 JSON 两种 content-type 均可
- 优先级：P1
- 类型：兼容性
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：两张独立 Pending 订单。
- 步骤：1) 以 `application/x-www-form-urlencoded` 发送一次。 2) 以 `application/json` 发送一次。
- 预期结果：两次均 200 且各自订单结算成功。
- 自动化建议：curl `-d` 与 `--json` 各一次。

### PAY-006 data 包裹自动展开
- 优先级：P2
- 类型：兼容性
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：Pending 订单。
- 步骤：1) 发送 `{"data":{"trackId":"T2","status":"paid","amount":210,"currency":"USD"}}`。
- 预期结果：200；成功按 data 内字段结算，不因外层缺 `trackId` 报错。
- 自动化建议：断言订单已 Paid。

### PAY-007 缺 orderId 时用 trackId 反查
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：attempt `T3` 关联订单 `PM-AAAA1111`。
- 步骤：1) 只传 `trackId=T3`、无 `orderId`。
- 预期结果：200 `ok`；订单 `PM-AAAA1111` 被结算；无 404。
- 自动化建议：SQL 断言该单 Paid。

### PAY-008 订单不存在 404 / attempt 不存在 409
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：`PM-FFFF0000` 不存在；`T404` 不在 attempts。
- 步骤：1) `orderId="PM-FFFF0000"`。 2) `trackId="T404"` 且无对应记录。
- 预期结果：1 返回 404；2 返回 409；两者均写 debug 记录且不新建订单。
- 自动化建议：断言状态码与 orders 行数不变。

### PAY-009 重复相同事件幂等
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/_utils/payment-settlement.js、sql/schema.sql payment_webhook_events
- 前置条件：PAY-004 已结算成功。
- 步骤：1) 重放完全相同的 webhook。 2) 查事件表与订单。
- 预期结果：200 `ok`；`payment_webhook_events` 不新增（`event_key` 唯一冲突被忽略）；订单不重复发邮件、不重复清车；settlement 返回 `{settled:false, reason:"duplicate"}`。
- 自动化建议：SQL `COUNT(*)` 前后相等；mock 邮件调用次数为 1。

### PAY-010 不足额但容差内视为足额
- 优先级：P0
- 类型：边界
- 涉及代码：functions/_utils/payment-settlement.js
- 前置条件：`final_total=210.00`，attempt `amount_cents=21000`。
- 步骤：1) 发送 `amount=209.60`（差 40 分）。 2) 另一单发送 `amount=209.49`（差 51 分）。
- 预期结果：第一单结算为 `Paid`；第二单 `orders.payment_status="Underpaid"`、attempt `status="Underpaid"`，且不发收款确认邮件（改发差额提醒，待确认文案）。
- 自动化建议：两单对照 SQL 断言；断言容差常量 50。

### PAY-011 超额支付触发告警但仍确认
- 优先级：P2
- 类型：边界
- 涉及代码：functions/_utils/payment-settlement.js
- 前置条件：应付 $210。
- 步骤：1) 发送 `amount=220`。
- 预期结果：200；订单 `Paid`；额外发送 Overpayment 告警邮件（reason `paid`）；`payment_webhook_events.amount_cents=22000`。
- 自动化建议：mock 邮件断言两次调用且标题含 Overpayment。

### PAY-012 failed / expired 结算
- 优先级：P1
- 类型：功能
- 涉及代码：functions/_utils/payment-settlement.js
- 前置条件：Pending 订单带 `pay_link`。
- 步骤：1) 发送 `status="failed"`。 2) 另单发送 `status="expired"`。
- 预期结果：两单 attempt 分别为 `Failed` / `Expired`；订单 `payment_status` 同步、`pay_link=NULL`、`payment_id=NULL`；`event_key` 末尾为 `:null`（无金额）。
- 自动化建议：SQL 断言三列；断言事件 key 格式。

### PAY-013 金额非正被拒
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：Pending 订单。
- 步骤：1) `status="paid"`、`amount=0`。 2) `amount=-5`。
- 预期结果：两次均 400 `Invalid payment amount or currency.`；订单保持 Pending。
- 自动化建议：断言 400 与订单状态。

### PAY-014 币种不符被拒
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：attempt `currency="USD"`。
- 步骤：1) 发送 `currency="EUR"`。 2) 发送缺 `currency`。
- 预期结果：1 返回 400 `Invalid payment amount or currency.`；2 按默认 USD 处理并成功（待确认，若实现要求必填则 400）。
- 自动化建议：断言第一种 400；记录第二种实测结果。

### PAY-015 未知状态被拒
- 优先级：P2
- 类型：异常
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：Pending 订单。
- 步骤：1) 发送 `status="refund_requested"`。
- 预期结果：400 `Unsupported payment status.`；订单不变；debug 表有记录。
- 自动化建议：curl 断言。

### PAY-016 waiting/confirming/paying/new 直接 200 不落库
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：Pending 订单。
- 步骤：1) 依次发送四种状态。
- 预期结果：均 200 `ok`；`payment_attempts.status` 仍为 `Pending`；`payment_webhook_events` 不新增。
- 自动化建议：SQL 断言无变化。

### PAY-017 所有请求写 debug 记录
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/checkout/webhook.js
- 前置条件：清空 `payment_webhook_debug`。
- 步骤：1) 发送 1 次无签名请求。 2) 发送 1 次未知状态请求。 3) 发送 1 次超长 body（>1500 字符）。
- 预期结果：debug 表新增 3 行；body 字段长度 ≤1500；包含签名校验失败原因。
- 自动化建议：SQL 断言 `LENGTH(body)<=1500` 与行数。

### PAY-018 迟到付款转 ManualPending
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/payment-settlement.js
- 前置条件：订单已被管理员手动确认（`payment_status="Paid"`、`order_status="Confirmed"`），随后旧 attempt 收到 paid 回调。
- 步骤：1) 发送该 attempt 的 paid 事件。
- 预期结果：订单不被回退；`payment_status="ManualPending"`（或保持并记录告警，按实现分支 already_settled/superseded_attempt）；触发 staff 告警 reason `manual_review`；不重复清车。
- 自动化建议：SQL 断言状态属于白名单集合；mock 邮件断言告警被调用。

### PAY-019 对账节流 120 秒
- 优先级：P2
- 类型：性能
- 涉及代码：functions/_utils/payment-reconcile.js
- 前置条件：订单 `payment_status="Pending"` 且 `payment_id` 非空。
- 步骤：1) 调用 reconcile（非 force）。 2) 立即再次调用。 3) 使用 `force:true` 调用。
- 预期结果：第 2 次返回 throttled/跳过且不请求 OxaPay；第 3 次绕过节流真实查询；`payment_reconcile_checks` 记录时间戳。
- 自动化建议：mock fetch 计数；断言第 2 次 0 次请求。

### PAY-020 sweep 条件与节流
- 优先级：P2
- 类型：功能
- 涉及代码：functions/_utils/payment-reconcile.js
- 前置条件：3 张 Pending 单：A 创建 20 分钟前、B 5 分钟前、C 无 `payment_id`。
- 步骤：1) 触发 sweep（无 orderId 的后台对账）。 2) 5 分钟内再触发。
- 预期结果：仅 A 被检查；B（<15 分钟）与 C（无 payment_id）跳过；默认 limit 5；300 秒内重复触发直接跳过（`payment_reconcile_state` key `sweep`）。
- 自动化建议：mock fetch 断言仅 A 的 trackId 被请求。

### PAY-021 对账金额不符标记 amount_mismatch
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/_utils/payment-reconcile.js
- 前置条件：订单应付 $210，mock OxaPay 返回 `amount=100`。
- 步骤：1) 触发对账。
- 预期结果：返回 `result` 含 `amount_mismatch`；订单不被置 Paid；不写 `payment_webhook_events` 的 paid 事件。
- 自动化建议：断言结果字符串与订单状态。

---

## 5. 订单查询与状态机（ORD）

行为说明：订单查询需通过 `getAuthorizedOrder`：要么 cookie 会话等于 `orders.session_id`，要么 `accessToken` 的 SHA-256 与 `payment_access_token_hash` 常量时间相等且未过期。状态机主路径 `Pending/Pending → Confirmed/Paid → Shipped`；放弃路径 `Pending → Abandoned/Expired`；凭证路径 `Pending → ProofSubmitted`，驳回后 `ProofRejected`。恢复链接有效期 7 天，过期或已转换返回 410。

### ORD-001 无权访问返回 404 而非 403
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/status.js、functions/_utils/order-access.js
- 前置条件：订单属于其他 session。
- 步骤：1) 不带 token 查询 `GET /api/checkout/status?orderId=PM-OTHER`。 2) 带错误 accessToken 查询。
- 预期结果：均 404 `Order not found.`（不泄露存在性）；订单字段不变。
- 自动化建议：断言 404 与同一文案。

### ORD-002 会话所有权查询成功
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/status.js
- 前置条件：订单由当前 cookie 会话创建。
- 步骤：1) `GET /api/checkout/status?orderId=<号>`。
- 预期结果：200；返回 `paymentStatus`、`paymentMethod`、`orderStatus`、`fulfillmentStatus`、`finalTotal`、`subtotal`、`shippingFee`、`items[]`；金额与库一致。
- 自动化建议：SQL 对比字段。

### ORD-003 accessToken 授权与过期
- 优先级：P0
- 类型：权限
- 涉及代码：functions/_utils/order-access.js
- 前置条件：订单 `payment_access_token_hash` 非空、`expires_at` 为 +30 天。
- 步骤：1) 清空 cookie，带正确 `accessToken` 查询。 2) 带错误 token。 3) 把 `expires_at` 改为昨天后再查。
- 预期结果：1 返回 200；2 返回 404；3 返回 404（过期）。
- 自动化建议：篡改 DB 后重放同一 token。

### ORD-004 订单号格式非法 400
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/checkout/status.js、functions/_utils/order-number.js
- 前置条件：无。
- 步骤：1) `orderId=abc`。 2) `orderId=" pm-abcd1234 "`。
- 预期结果：1 返回 400；2 归一化为 `PM-ABCD1234` 后查询（存在则 200，不存在 404）。
- 自动化建议：参数化断言。

### ORD-005 pending 接口返回最近待付单
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/pending.js
- 前置条件：当前会话有 2 张历史单，最新一张为 Pending/Pending。
- 步骤：1) `GET /api/checkout/pending`。
- 预期结果：200 `{hasPending:true, order:{...}}`；返回的是最新 Pending 单；若只有 Paid 单则 `hasPending:false` 且无 `order` 字段。
- 自动化建议：SQL 造两张单对照。

### ORD-006 decline 放弃订单
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/decline.js
- 前置条件：Pending 订单，存在 Pending attempt 与 `partner_deductions` 行。
- 步骤：1) POST `{orderId}`。 2) 查三表。
- 预期结果：200 `{orderStatus:"Abandoned"}`；订单 `order_status="Abandoned"`、`payment_status="Expired"`、`pay_link` 与 token 清空、`abandoned_at` 非空；attempt 变 `Cancelled`；该单 `partner_deductions` 被删除，可用余额恢复。
- 自动化建议：SQL 断言四列 + 扣减行数 0。

### ORD-007 decline 非 Pending 返回 409
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/checkout/decline.js
- 前置条件：已 Paid 订单。
- 步骤：1) POST decline。
- 预期结果：409 `Order is no longer pending.`；订单不变。
- 自动化建议：SQL diff 为空。

### ORD-008 pay-link 已支付返回 isPaid
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/pay-link.js
- 前置条件：订单 `payment_status="Paid"` 或 `order_status="Confirmed"`。
- 步骤：1) `GET /api/checkout/pay-link?orderId=<号>`（带 accessToken 或同会话）。
- 预期结果：200 `{isPaid:true}`；不创建新 OxaPay 会话，不新增 `payment_attempts`。
- 自动化建议：断言 body 与 attempts 行数。

### ORD-009 pay-link 手工支付方式走 redirectToManual
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/pay-link.js
- 前置条件：订单 `payment_method="Wise"`（历史数据）。
- 步骤：1) 请求 pay-link。
- 预期结果：200 `{redirectToManual:true, finalTotal:<数值>}`；不生成 payLink。
- 自动化建议：SQL 造历史单后断言。

### ORD-010 pay-link 非 Pending 409 与每次新建会话
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/api/checkout/pay-link.js
- 前置条件：Pending 订单已有旧 `pay_link`。
- 步骤：1) 请求 pay-link 两次。 2) 查询 attempts。
- 预期结果：两次均 200 且返回不同的新 `payLink`（不复用旧链接）；`payment_attempts` 新增 2 行；订单 `payment_id` 更新为最新 trackId。另用已 Shipped 订单请求应 409 `Order can no longer be paid.`。
- 自动化建议：断言两个 URL 不等 + attempts 计数。

### ORD-011 save-draft 生成 7 天恢复 token
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/save-draft.js
- 前置条件：合法邮箱。
- 步骤：1) POST `{email:"a@b.com", customerName, countryCode, promoCode}`。 2) 查 `abandoned_checkouts`。
- 预期结果：200 `{success:true, recoveryToken:<16 位>}`；表中按 `cart_session_id` upsert 1 行，`recovery_token` 长度 16、`expires_at = now + 7 天`、`status="pending"`；`cart_aliases` 新增 `(a@b.com, session_id, verified=0)`。
- 自动化建议：SQL 断言 token 长度与时间差 ≈ 604800 秒。

### ORD-012 save-draft 邮箱非法与限流
- 优先级：P2
- 类型：异常
- 涉及代码：functions/api/checkout/save-draft.js
- 前置条件：固定 IP。
- 步骤：1) 提交 `email="bad"`。 2) 连续提交 11 次合法请求。
- 预期结果：1 返回 400（validator 文案）且不 upsert；2 第 11 次返回 429（限流 10 次/600 秒）。
- 自动化建议：统计 429 序号。

### ORD-013 恢复链接过期或已转换返回 410
- 优先级：P0
- 类型：边界
- 涉及代码：functions/api/checkout/resume/[token].js
- 前置条件：token A `expires_at` 为昨天；token B `status="converted"`；token C `status="expired"`。
- 步骤：1) 依次 GET `/api/checkout/resume/<token>`。
- 预期结果：三者均 410 `This recovery link has expired. Please visit our store to start a new order.`。
- 自动化建议：SQL 造三态后参数化断言。

### ORD-014 恢复链接未带校验参数只返回促销码
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/resume/[token].js
- 前置条件：有效 token，草稿含 email/phone/address。
- 步骤：1) GET resume 不带 `v`。 2) 检查响应。
- 预期结果：200；`draft` 仅含 `promoCode`；响应不含 email、phone、address、postalCode；`recovery_clicked_at` 被更新、`status` 变 `clicked`。
- 自动化建议：断言 JSON 键集合恰为 `['promoCode']`。

### ORD-015 正确 email hash 才返回完整草稿
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/resume/[token].js
- 前置条件：`v = SHA-256(email 小写) 前 12 位`。
- 步骤：1) 带正确 `v` GET。 2) 带错误 `v`（如全 0）。
- 预期结果：1 返回完整 draft（email/customerName/countryCode/promoCode/phone/address/postcode）；2 仅返回 promoCode。
- 自动化建议：脚本计算 sha256 前 12 位后对比。

### ORD-016 convert 标记转化
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/checkout/convert.js
- 前置条件：有效 recoveryToken。
- 步骤：1) POST `{recoveryToken, orderNumber:"PM-AAAA1111"}`。 2) 重复 POST。 3) 缺参数 POST。
- 预期结果：1 返回 200 `{success:true}` 且该行 `status="converted"`、`order_number` 写入；2 返回 200 且不报错（幂等 UPDATE）；3 返回 400。
- 自动化建议：SQL 断言 status 与 order_number。

### ORD-017 resume-order 将订单明细并回购物车
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/resume-order.js
- 前置条件：当前会话有一张 Pending 单，购物车为空。
- 步骤：1) POST `{orderId}`。 2) 查 `cart_items` 与 `order_cart_merges`。
- 预期结果：200 `{cart, order}`；购物车出现该单全部 items 且数量一致；`order_cart_merges` 新增 `(order_id, cart_session_id)` 行。
- 自动化建议：SQL 断言 items 数量与合并行。

### ORD-018 resume-order 重复调用不重复累加
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/api/checkout/resume-order.js
- 前置条件：ORD-017 已执行。
- 步骤：1) 再次 POST 同一 orderId。 2) 统计数量。
- 预期结果：200；购物车数量与首次相同（不翻倍）；`order_cart_merges` 仍 1 行。
- 自动化建议：断言 `cart_items.quantity` 相等。

### ORD-019 合并后同 spec 超 999 封顶
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/checkout/resume-order.js、functions/_utils/cart.js
- 前置条件：购物车已有 spec A 数量 800，订单中同 spec 数量 500。
- 步骤：1) resume-order。
- 预期结果：合并后该 spec 数量为 999（封顶）；接口 200 且不报错。
- 自动化建议：SQL 断言 999。

### ORD-020 resume-order 非本会话或非 Pending 返回 404
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/checkout/resume-order.js
- 前置条件：订单属于他人或已 Paid。
- 步骤：1) POST 该 orderId。 2) 传非法格式 orderId。 3) 带外域 Origin。
- 预期结果：1 返回 404 `Pending order not found.`；2 返回 400；3 返回 403。
- 自动化建议：三态参数化断言。

---

## 6. 支付凭证上传（PROOF）

行为说明：`POST /api/checkout/upload-proof` 接收 multipart，按订单号限流 5 次/小时；单文件上限 10MB；对象写入 R2，key 形如 `payment-proofs/<order>_<timestamp>_<sanitized-name>`，强制 `application/octet-stream` 与 `contentDisposition: attachment`。成功后 `payment_status` 置 `ProofSubmitted`（仅当 `order_status="Pending"`），`payment_proof_url` 以逗号分隔多文件，并通知客户与 staff。

### PROOF-001 上传成功并转 ProofSubmitted
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：Pending 订单；PNG 文件 2MB。
- 步骤：1) POST multipart（orderNumber、file、note、transferAmount、transactionRef）。 2) 查 R2 与订单。
- 预期结果：200；订单 `payment_status="ProofSubmitted"`；`payment_proof_url` 含 1 个 key 且以 `payment-proofs/<order>_` 开头；`payment_proof_note`、`transfer_amount`、`transaction_ref` 落库；R2 对象 contentType 为 `application/octet-stream`；客户与 staff 各收 1 封邮件。
- 自动化建议：miniflare R2 断言对象与 metadata；SQL 断言列。

### PROOF-002 超过 10MB 返回 400
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：Pending 订单。
- 步骤：1) 上传 11MB 文件（文件名 `big.png`）。 2) 上传恰好 10MB 文件。
- 预期结果：1 返回 400 `File "big.png" exceeds 10MB limit.` 且无 R2 写入；2 通过。
- 自动化建议：构造 Buffer 后断言 400 与 R2 `list()` 为空。

### PROOF-003 无文件返回 400
- 优先级：P2
- 类型：异常
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：Pending 订单。
- 步骤：1) 只传 orderNumber，不传文件。
- 预期结果：400 `Please upload at least one payment proof.`；订单状态不变。
- 自动化建议：form-data 无 file 项。

### PROOF-004 已支付订单拒绝上传
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：`payment_status="Paid"` 的订单。
- 步骤：1) 上传凭证。
- 预期结果：409 `Order is already paid.`；`payment_proof_url` 不变。
- 自动化建议：SQL 前后相等。

### PROOF-005 授权失败 404
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/checkout/upload-proof.js、functions/_utils/order-access.js
- 前置条件：他人订单或错误 accessToken。
- 步骤：1) 上传到该订单号。 2) 缺 orderNumber。
- 预期结果：1 返回 404 `Order not found or access denied.`；2 返回 400；均无 R2 写入。
- 自动化建议：断言状态码与 R2 列表。

### PROOF-006 限流 5 次/小时/订单
- 优先级：P2
- 类型：性能
- 涉及代码：functions/api/checkout/upload-proof.js、functions/_utils/rate-limit.js
- 前置条件：同一订单号。
- 步骤：1) 连续上传 6 次合法小文件。
- 预期结果：前 5 次 200；第 6 次 429；`payment_proof_url` 最多含 5 个 key。
- 自动化建议：统计状态码序列并 split 逗号计数。

### PROOF-007 多文件逗号分隔与文件名清洗
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：Pending 订单。
- 步骤：1) 一次上传 2 个文件，其中一个名为 `../../evil name.png`。
- 预期结果：200；`payment_proof_url` 含 2 个以逗号分隔的 key；key 中不含 `..` 或空格（被清洗），且不越出 `payment-proofs/` 前缀。
- 自动化建议：断言 key 正则 `^payment-proofs/PM-[A-F0-9]{12}_\d+_[A-Za-z0-9._-]+$`。

### PROOF-008 跨域上传被拒 403
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/checkout/upload-proof.js
- 前置条件：合法订单与文件。
- 步骤：1) 带 `Origin: https://evil.example` 上传。
- 预期结果：403；无 R2 写入、无状态变更。
- 自动化建议：curl 带 Origin 头断言。

## 7. 分销账户（PTN）

行为说明：注册限流 5 次/600 秒，创建 `partners(status="pending")` 并发送含 `/api/partner/verify?token=` 的验证邮件；登录限流 5 次/300 秒，成功后先删除该伙伴全部旧会话再插入新会话（单会话模型），token 形如 `psk_` + 32 字节盐；`status!=="active"` 一律 403。验证链接 token 必须是 64 位 hex，成功跳 `/partner?verified=1`，失效跳 `verified=invalid`，已激活跳 `verified=already`。子码创建受 `MAX_TOTAL_ALLOCATION=0.15` 与 `MAX_SINGLE_RATE=0.20` 双重约束。

### PTN-001 登录成功返回 psk_ token 与伙伴信息
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/partner/login.js
- 前置条件：伙伴 active，密码已用 PBKDF2 存储。
- 步骤：1) POST `{email, password}`。 2) 查 `partner_sessions`。
- 预期结果：200；`token` 以 `psk_` 开头且长度 = 4 + 64；`partner` 含 `id/name/role/mainCode/clicksBase/codes`；`partner_sessions` 恰 1 行，`expires_at` ≈ now + `PARTNER_SESSION_TTL_HOURS`（默认 24 小时）。
- 自动化建议：断言 token 前缀与长度；SQL 断言行数与过期时间差。

### PTN-002 重复登录只保留一个会话
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/api/partner/login.js
- 前置条件：已登录一次，持有 token1。
- 步骤：1) 再次登录得 token2。 2) 用 token1 调 dashboard。 3) 查 `partner_sessions`。
- 预期结果：`partner_sessions` 仅 1 行且为 token2；token1 调 dashboard 返回 401 `Session expired or not found. Please log in again.`。
- 自动化建议：SQL `COUNT(*)` 与旧 token 请求状态码。

### PTN-003 密码错误与非 active 状态
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/partner/login.js
- 前置条件：partner A 密码错误；partner B `status="pending"` 密码正确。
- 步骤：1) 用 A 的错误密码登录。 2) 用 B 的正确密码登录。 3) 用不存在邮箱登录。
- 预期结果：1、3 均 401 `Invalid email or password.`；2 返回 403 `Please verify your email first. Check your inbox for the activation link.`；三者都不写 `partner_sessions`。
- 自动化建议：断言状态码与文案；SQL 会话表不变。

### PTN-004 登录缺字段与格式非法
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/partner/login.js
- 前置条件：无。
- 步骤：1) 只传 email。 2) email=`not-an-email`、password=`x`。
- 预期结果：1 返回 400 `Email and password are required.`；2 返回 401 `Invalid email or password.`（不暴露格式细节）。
- 自动化建议：参数化断言。

### PTN-005 登录限流 5 次/300 秒
- 优先级：P1
- 类型：性能
- 涉及代码：functions/api/partner/login.js、functions/_utils/rate-limit.js
- 前置条件：固定 IP。
- 步骤：1) 连续 6 次错误密码登录。
- 预期结果：前 5 次 401；第 6 次 429 `Too many login attempts. Please try again later.`。
- 自动化建议：统计首个 429 序号为 6。

### PTN-006 注册成功创建 pending 伙伴并发验证邮件
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/partner/signup.js
- 前置条件：邮箱未注册。
- 步骤：1) POST `{name:"Acme", email:"new@acme.com", password:"secret1"}`。 2) 查 `partners` 与邮件。
- 预期结果：200 `{success:true, partnerName, pendingVerification:true, message:"Verification email sent. Please confirm your email before logging in."}`；`partners.status="pending"`、`role="Partner"`、`clicks_base=0`、`verification_token` 为 64 位 hex；邮件主题 `Confirm your PEPMAKE partner email`，链接含 `/api/partner/verify?token=`。
- 自动化建议：SQL 断言行；mock sendEmail 断言主题与链接正则。

### PTN-007 主码生成规则与冲突回退
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/partner/signup.js
- 前置条件：已存在 `main_code="NEWACME10"` 等冲突数据（可预置同前缀）。
- 步骤：1) 注册 `newacme@x.com`。 2) 强制 2 位后缀全部冲突后再注册。
- 预期结果：1 的 `main_code` 为邮箱前缀大写去非 `[A-Z0-9]` 取前 6（`NEWACM`）+2 位数字（10–99），共 8 位；冲突时改 3 位数字（100–999）；全部冲突返回 500 `Could not generate a unique referral code. Please try again.`。
- 自动化建议：SQL 预置冲突；断言长度与字符集 `/^[A-Z0-9]{8,9}$/`。

### PTN-008 重复邮箱注册 409
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/partner/signup.js
- 前置条件：`partner@acme.com` 已存在。
- 步骤：1) 用同邮箱（大小写不同）注册。
- 预期结果：409 `This email is already registered. Please log in instead.`；`partners` 行数不变。
- 自动化建议：SQL 计数。

### PTN-009 密码长度与必填校验
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/partner/signup.js
- 前置条件：无。
- 步骤：1) password=`12345`（5 位）。 2) password=`123456`。 3) 缺 name。
- 预期结果：1 返回 400 `Password must be at least 6 characters.`；2 通过；3 返回 400 `Name and email are required.`。
- 自动化建议：参数化；配置 `MIN_PASSWORD_LENGTH=8` 时文案应为 8，断言取配置值。

### PTN-010 注册限流 5 次/600 秒
- 优先级：P2
- 类型：性能
- 涉及代码：functions/api/partner/signup.js
- 前置条件：固定 IP。
- 步骤：1) 连续 6 次注册不同邮箱。
- 预期结果：第 6 次 429 `Too many registration attempts. Please try again later.`；仅前 5 次可能建号（若邮箱唯一）。
- 自动化建议：统计 429 序号。

### PTN-011 验证链接激活账户
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/partner/verify.js
- 前置条件：pending 伙伴，`verification_token` 64 位 hex。
- 步骤：1) `GET /api/partner/verify?token=<token>`（关闭自动跳转）。 2) 查库。 3) 再次访问同一链接。
- 预期结果：1 返回 302 至 `/partner?verified=1`；库中 `status="active"`、`verified_at` 非空、`verification_token=NULL`；3 返回 302 至 `verified=already`。
- 自动化建议：curl `-I` 断言 Location；SQL 断言三列。

### PTN-012 非法/过期验证 token 跳转 invalid
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/partner/verify.js
- 前置条件：准备缺失 token、16 位短 token、非 hex token、随机 64 位 hex。
- 步骤：1) 依次访问四种链接。
- 预期结果：均 302 至 `/partner?verified=invalid`；无 partners 行被更新。
- 自动化建议：断言 Location 与 DB diff 为空。

### PTN-013 登出删除会话且恒 200
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/partner/logout.js
- 前置条件：已登录持有 token。
- 步骤：1) POST logout 带 Bearer。 2) 用同 token 调 dashboard。 3) 不带 Bearer 再 POST logout。
- 预期结果：1 返回 200 `{success:true}` 且 `partner_sessions` 该行删除；2 返回 401；3 仍返回 200。
- 自动化建议：SQL 断言行数；断言两次状态码均 200。

### PTN-014 创建子码成功并落库字段
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/partner/codes.js
- 前置条件：active 伙伴 `main_code="ACME"`，持有 `psk_` token。
- 步骤：1) POST `{mainCode:"ACME", suffix:"summer-10", discountRate:0.1, commissionRate:0.05}`。 2) 查 `partner_codes`。
- 预期结果：200 `{success:true, campaignCode:"ACME-SUMMER-10"}`；行内 `validity_type="permanent"`、`customer_discount_rate=0.1`、`partner_commission_rate=0.05`。
- 自动化建议：SQL 断言字段与大小写归一。

### PTN-015 费率合计超 15% 被拒
- 优先级：P0
- 类型：边界
- 涉及代码：functions/api/partner/codes.js
- 前置条件：同上。
- 步骤：1) discount=0.10、commission=0.06。 2) discount=0.10、commission=0.05。 3) discount=0.15、commission=0.0001。
- 预期结果：1 返回 400 `Total margin (discount + commission) cannot exceed 15%.`；2 通过；3 通过（0.1501 > 0.15+0.0001 判定为等于，不拒）。
- 自动化建议：参数化断言；断言边界 epsilon 0.0001。

### PTN-016 单项费率越界被拒
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/partner/codes.js（toRate）
- 前置条件：同上。
- 步骤：1) discountRate=0.25。 2) commissionRate=-0.1。 3) discountRate=`"abc"`（非数字）。
- 预期结果：1、2 返回 400 `Rates must be between 0% and 20%.`；3 使用默认值（discount 0.10）而非 0，创建成功。
- 自动化建议：断言 3 的落库值等于默认 `DEFAULT_DISCOUNT_RATE`。

### PTN-017 suffix 清洗与长度上限
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/partner/codes.js
- 前置条件：同上。
- 步骤：1) suffix=`"  sp ace!@#  "`。 2) suffix 31 位。 3) suffix 为空串。
- 预期结果：1 清洗为 `SPACE` 并创建 `ACME-SPACE`；2、3 返回 400 `Suffix can only contain letters, numbers, and hyphens (max 30 chars).`。
- 自动化建议：断言 campaignCode 值。

### PTN-018 越权操作他人子码被拒
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/partner/codes.js
- 前置条件：伙伴 A 持有 token；伙伴 B 有子码 `BETA-X`。
- 步骤：1) A POST `{mainCode:"BETA", suffix:"NEW"}`。 2) A DELETE `{campaignCode:"BETA-X"}`。 3) A GET `?mainCode=BETA`。
- 预期结果：1 返回 403 `You can only create codes for your own partner account.`；2 返回 403 `You can only delete your own campaign codes.`；3 返回 403 `You can only list your own campaign codes.`；B 的数据不变。
- 自动化建议：SQL diff 为空。

### PTN-019 重复子码 409 与不存在 404
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/partner/codes.js
- 前置条件：已存在 `ACME-SUMMER`。
- 步骤：1) 再次创建同 suffix。 2) DELETE 不存在的 campaignCode。
- 预期结果：1 返回 409 `This referral code already exists.`；2 返回 404 `Campaign code not found.`。
- 自动化建议：curl 断言。

### PTN-020 子码列表排序与字段
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/partner/codes.js
- 前置条件：同一伙伴有 3 个子码，创建时间不同。
- 步骤：1) GET `?mainCode=ACME`。
- 预期结果：200；`codes` 按 `created_at DESC` 排列；每项含 `campaign_code/campaign_name/customer_discount_rate/partner_commission_rate/validity_type/valid_until/usage_limit/usage_count/created_at`。
- 自动化建议：断言首项为最新创建；断言键集合。

---

## 8. 分销看板与佣金（DASH）

行为说明：`GET /api/partner/dashboard` 返回伙伴码列表、点击数、最近 50 单、扣减明细与可用余额。`totalClicks = clicks_base + COUNT(traffic_clicks)`。`totalEarned` 只累加 `payment_status` 为 `Paid` 或 `Completed` 的佣金；`availableBalance = (earned - deducted).toFixed(2)`。手机号与邮箱一律脱敏。佣金被自推荐阻断的订单返回 `commissionBlocked:true`。

### DASH-001 未授权 401
- 优先级：P0
- 类型：权限
- 涉及代码：functions/api/partner/dashboard.js
- 前置条件：无。
- 步骤：1) 不带 Authorization 请求。 2) 带随机 `psk_` token。
- 预期结果：均 401 `Session expired or not found. Please log in again.`。
- 自动化建议：断言 401 与文案。

### DASH-002 点击数为基础值加追踪记录
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/api/partner/dashboard.js
- 前置条件：`clicks_base=10`，`traffic_clicks` 有 3 行属于该伙伴。
- 步骤：1) GET dashboard。
- 预期结果：`totalClicks=13`；新增 1 条点击后变 14。
- 自动化建议：SQL 计数后断言相等。

### DASH-003 订单最多 50 单且脱敏
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/partner/dashboard.js（maskPhone）
- 前置条件：该伙伴 60 张订单；买家电话 `+1 (555) 010-2030`。
- 步骤：1) GET dashboard。 2) 检查 `orders.length` 与 `customerPhone`。
- 预期结果：`orders.length=50`；首单为 `created_at` 最新；`customerPhone` 为脱敏串（去分隔符后前 3 + `*` + 后 4，例如 `155****2030` 形态），长度 ≥7；不足 7 位时为 `***` + 后 3 位。
- 自动化建议：断言长度、正则 `/\*+/`、不含完整号码。

### DASH-004 佣金只统计 Paid/Completed
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/api/partner/dashboard.js
- 前置条件：同一伙伴 3 单：Paid 佣金 10、Completed 佣金 5、Pending 佣金 99。
- 步骤：1) GET dashboard。 2) 读 `totalEarned`。
- 预期结果：`totalEarned=15.00`；Pending 单佣金不计入。
- 自动化建议：SQL 独立求和后对比。

### DASH-005 扣减与可用余额
- 优先级：P0
- 类型：数据一致性
- 涉及代码：functions/api/partner/dashboard.js
- 前置条件：earned=100.00，`partner_deductions` 两行 20 与 30。
- 步骤：1) GET dashboard。
- 预期结果：`totalDeducted=50.00`、`availableBalance="50.00"`（字符串两位小数）；`deductions[].id` 以 `PM-DED-` 开头。
- 自动化建议：断言字符串格式 `/^\d+\.\d{2}$/`。

### DASH-006 自推荐订单的佣金阻断标记
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/api/partner/dashboard.js、functions/_utils/checkout-service.js
- 前置条件：订单 `self_referral_blocked=1`、`partner_commission_rate=0`。
- 步骤：1) GET dashboard。 2) 定位该单。
- 预期结果：该单 `commissionBlocked=true`、`commissionRate=0`、`commission=0`；前端 Affiliate 行出现 blocked 标记。
- 自动化建议：断言布尔与数值；playwright 断言标记元素可见。

### DASH-007 旧 schema 回退不 500
- 优先级：P2
- 类型：兼容性
- 涉及代码：functions/api/partner/dashboard.js
- 前置条件：模拟缺少 `discount_amount` 等列的数据库（或 mock 首次查询抛错）。
- 步骤：1) GET dashboard。 2) 检查日志。
- 预期结果：200 返回订单（`discount/discountRate/commissionRate` 可能为 0/undefined）；日志出现 event `partner_dashboard_legacy_schema`；不返回 500。
- 自动化建议：mock D1 prepare 首次 reject。

### DASH-008 管理端邮箱脱敏规则
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/admin/partners.js（maskEmail）
- 前置条件：伙伴邮箱 `ab@x.com` 与 `alice@x.com`。
- 步骤：1) GET `/api/admin/partners`。 2) 检查两个 email 字段。
- 预期结果：`ab@x.com` → `a***@x.com`；`alice@x.com` → `al***e@x.com`；响应中不出现完整邮箱。
- 自动化建议：断言正则 `^[^@]{1,2}\*+[^@]?@`。

---

## 9. 管理后台（ADM）

行为说明：所有 `/api/admin/*` 需 `Authorization: Bearer <admin token>`，token 必须含 `isAdmin:true` 且 `tokenType="admin"`，否则 401；`product-costs` 与 `shipping-rates` 的写操作另需超管（否则 403 `Super admin privileges required.`）。登录限流默认 5 次/5 分钟，未配置密钥返回 503。发货要求订单同时满足 `order_status="Confirmed"` 与 `payment_status="Paid"`。

### ADM-001 登录成功签发 24 小时 token
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/admin/login.js
- 前置条件：`ADMIN_PASSWORD` 已配置。
- 步骤：1) POST `{password}`。 2) 解码 JWT。
- 预期结果：200 `{success:true, token, isSuperAdmin:false}`；payload 含 `sub="admin"`、`isAdmin:true`、`tokenType="admin"`，`exp-iat=86400`。
- 自动化建议：jwt decode 断言字段与 TTL。

### ADM-002 超管密码识别与错误密码延时
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/admin/login.js
- 前置条件：`ADMIN_PASSWORD` 与 `SUPER_ADMIN_PASSWORD` 均配置。
- 步骤：1) 用超管密码登录。 2) 用错误密码登录并计时。
- 预期结果：1 返回 `isSuperAdmin:true`；2 返回 401 `Invalid password.` 且耗时 ≥800ms。
- 自动化建议：断言布尔与耗时下限。

### ADM-003 未配置密钥 503 / 空密码 400
- 优先级：P2
- 类型：异常
- 涉及代码：functions/api/admin/login.js
- 前置条件：移除 `ADMIN_JWT_SECRET`、`JWT_SECRET`、两个密码变量。
- 步骤：1) POST `{password:"x"}`。 2) 恢复配置后 POST `{password:"   "}`。
- 预期结果：1 返回 503 `Admin authentication is not configured on the server.`；2 返回 400 `Password is required.`。
- 自动化建议：环境变量切换后 curl。

### ADM-004 登录限流 5 次/窗口
- 优先级：P1
- 类型：性能
- 涉及代码：functions/api/admin/login.js
- 前置条件：默认 `LOGIN_RATE_MAX=5`、窗口 5 分钟。
- 步骤：1) 连续 6 次错误密码。
- 预期结果：第 6 次 429 `Too many login attempts. Please try again later.`。
- 自动化建议：统计首个 429。

### ADM-005 所有后台接口鉴权统一 401
- 优先级：P0
- 类型：权限
- 涉及代码：functions/_utils/admin-auth.js
- 前置条件：无 token / 伪造 token / 伙伴 `psk_` token / 游客 JWT（无 isAdmin）。
- 步骤：1) 分别请求 `/api/admin/orders`、`/api/admin/partners`、`/api/admin/messages`、`/api/admin/manual-confirm`。
- 预期结果：全部 401；伪造 token 时文案 `Invalid or expired admin token.`；缺头时 `Missing or invalid Authorization header.`。
- 自动化建议：参数化 4×4 断言，均 401。

### ADM-006 订单列表筛选与分页边界
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/admin/orders.js
- 前置条件：库中 120 单，混合状态。
- 步骤：1) `?status=Paid&limit=10`。 2) `?limit=1000`。 3) `?limit=1`。 4) 用上页 `nextCursor` 再请求。
- 预期结果：1 只返回 `payment_status="Paid"`；2 limit 被 clamp 为 100；3 clamp 为 10；4 返回更旧 id 的单且 `nextCursor` 变化；每单含 `items[]`（`name/specName/price/quantity`）。
- 自动化建议：断言 `orders.length` 与 id 单调递减。

### ADM-007 发货需已确认且已支付
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/admin/orders.js
- 前置条件：订单 `Confirmed/Paid`。
- 步骤：1) POST `{orderNumber, carrier:"DHL", trackingNumber:"123"}`。 2) 查库与邮件。
- 预期结果：1 返回 200 `{success:true, message:"Order <号> shipped via DHL."}`；库中 `fulfillment_status="Shipped"`、`carrier`、`tracking_number` 写入；邮件主题 `[PEPMAKE] Parcel Dispatched - Order <号>`。
- 自动化建议：SQL 断言三列；mock 邮件。

### ADM-008 状态不符发货被拒
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/admin/orders.js
- 前置条件：订单 `Pending/Pending`。
- 步骤：1) POST 发货。 2) 缺 carrier。
- 预期结果：1 返回 400，文案含 `Order must be confirmed and paid before shipping. Current status: "Pending/Pending".`；2 返回 400 `Carrier and tracking number are required.`；库中 `fulfillment_status` 仍为 `Unfulfilled`。
- 自动化建议：断言 400 与字段未变。

### ADM-009 并发发货冲突 409
- 优先级：P2
- 类型：数据一致性
- 涉及代码：functions/api/admin/orders.js
- 前置条件：两请求同时发货同一单（第二个在第一个成功后执行）。
- 步骤：1) 连续两次 POST 不同 trackingNumber。
- 预期结果：第二次 409 `Order status changed. Refresh and try again.`（因 WHERE 条件已不匹配）；库中保留第一次的 trackingNumber。
- 自动化建议：断言第二次 409 与最终值。

### ADM-010 更新内部备注
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/admin/orders.js
- 前置条件：任意订单。
- 步骤：1) POST `{orderNumber, action:"update_notes", notes:"  called customer  "}`。
- 预期结果：200 `{success:true, adminNotes:"called customer", message:"Internal notes updated."}`；库中 `admin_notes` 已 trim。
- 自动化建议：SQL 断言无前后空格。

### ADM-011 手动确认通过
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/admin/manual-confirm.js
- 前置条件：订单 `Pending/Pending` 且会话有购物车内容。
- 步骤：1) POST `{orderNumber, action:"approve"}`。 2) 查订单与购物车。
- 预期结果：200 `{action:"approved", message:"Order confirmed and customer notified."}`；订单 `payment_status="Paid"`、`order_status="Confirmed"`、`confirmed_at` 非空；该 `session_id` 购物车清空；客户收邮件主题 `[PEPMAKE] Order Confirmed - <号>`。
- 自动化建议：SQL 断言 + `cart_items` 为空。

### ADM-012 重复确认与不可确认状态
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/admin/manual-confirm.js
- 前置条件：已 Paid 订单；另一单 `order_status="Shipped"`。
- 步骤：1) approve 已支付单。 2) approve 已发货单。 3) 传 `action:"maybe"`。
- 预期结果：1 返回 409 `Order is already paid.`；2 返回 409 `Order is not in a state that can be approved.`；3 返回 400 `Action must be approve or reject.`。
- 自动化建议：参数化断言。

### ADM-013 驳回订单必须填写反馈
- 优先级：P0
- 类型：异常
- 涉及代码：functions/api/admin/manual-confirm.js
- 前置条件：`payment_status="ProofSubmitted"` 的订单。
- 步骤：1) POST reject 不带 feedback。 2) POST reject 带 `feedback:"Receipt unreadable"`。
- 预期结果：1 返回 400 `Feedback is required when rejecting.`；2 返回 200 `{action:"rejected", message:"Feedback sent to customer."}`，库中 `payment_status="ProofRejected"`、`staff_feedback` 写入，客户收主题 `[PEPMAKE] Payment Update - <号>` 邮件。
- 自动化建议：SQL 断言两列；mock 邮件断言主题。

### ADM-014 单笔对账与批量 sweep
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/admin/reconcile-payments.js
- 前置条件：Pending 单带 `payment_id`；mock OxaPay 返回 paid。
- 步骤：1) POST `{orderId}`。 2) 空 body POST。 3) POST `{orderId:"bad"}`。
- 预期结果：1 返回 `{success:true, orderNumber, result}` 且订单结算；2 返回 `{success:true, ...sweep}`（limit 20、olderThanMinutes 10、force）；3 返回 400 `Invalid order ID.`。
- 自动化建议：mock fetch 断言调用参数含 force:true。

### ADM-015 分销商汇总与额度下限
- 优先级：P1
- 类型：数据一致性
- 涉及代码：functions/api/admin/partners.js
- 前置条件：某伙伴 earned $50、deducted $80（异常数据）。
- 步骤：1) GET `/api/admin/partners`。
- 预期结果：`storeCreditBalance=0`（`Math.max(0, earned-deducted)`）；`withdrawalPolicy="Store Credit Offset Only (Non-withdrawable as USDT)"`；`totalOrders` 只计 Paid/Completed/Shipped。
- 自动化建议：SQL 对照。

### ADM-016 成本价仅超管可改
- 优先级：P1
- 类型：权限
- 涉及代码：functions/api/admin/product-costs.js
- 前置条件：普通管理员 token 与超管 token 各一。
- 步骤：1) 普通管理员 POST `{specId, costRmb:10}`。 2) 超管 POST `{specId, costRmb:-5}`。 3) 缺 specId。
- 预期结果：1 返回 403 `Super admin privileges required.`；2 返回 200 且 `cost_rmb=0`（负值归零）；3 返回 400 `specId is required.`。
- 自动化建议：两种 token 参数化；SQL 断言 0。

### ADM-017 运费规则保存与默认值
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/admin/shipping-rates.js
- 前置条件：超管 token。
- 步骤：1) POST 缺 `channelName`。 2) POST `{countryCode:"us", countryName:"United States", channelName:"DHL", baseWeight:0, basePrice:-3}`。 3) 有 id 的更新。
- 预期结果：1 返回 400 `Country code, country name, and channel name are required.`；2 返回 200，库中 `country_code="US"`、`base_weight=0.5`、`base_price=0`、`estimated_days="3-5 Days"`；3 走 UPDATE 不新增行。
- 自动化建议：SQL 断言默认值与行数不变。

### ADM-018 消息收件箱只读
- 优先级：P2
- 类型：权限
- 涉及代码：functions/api/admin/messages.js
- 前置条件：有 contact 与 custom 消息各 1 条。
- 步骤：1) GET `?type=contact&limit=500`。 2) GET `?type=custom`。 3) POST 任意 body。 4) DELETE。
- 预期结果：1 返回 `messages` 且 `limit` clamp 为 200；2 返回 `inquiries`；3、4 返回 405 `This inbox is read-only.`。
- 自动化建议：断言键存在与 405。

### ADM-019 区域伙伴校验与开关
- 优先级：P2
- 类型：功能
- 涉及代码：functions/api/admin/regional-partners.js
- 前置条件：超管 token；`mapLocations` 中存在的国家码 `US`，不存在的 `ZZ`。
- 步骤：1) create 缺 name。 2) create `{code:"ZZ"}`（默认 show_on_map）。 3) create `{code:"US", name:"X", record_type:"agent"}`。 4) toggle 该记录。 5) delete 该记录。
- 预期结果：1 返回 400 `Name is required.`；2 返回 400 `该国家代码还没有首页地图点位。`；3 返回 400 `记录类型无效。`；4 返回 `Partner status toggled.` 且 `is_active` 翻转；5 返回 `Partner deleted.` 且行删除。
- 自动化建议：SQL 断言 is_active 与行数。

---

## 10. 点击追踪（CLICK）

行为说明：`POST /api/partner/track-click` 接收 `{refCode}`，先按 `partner_codes.campaign_code` 匹配，再回落 `partners.main_code`；两者都不命中返回 404。命中后每次请求都写一条 `traffic_clicks`（无去重），IP 取 `CF-Connecting-IP` → `X-Forwarded-For` → `127.0.0.1`，UA 截断 255 字符。

### CLICK-001 缺参数与格式非法
- 优先级：P1
- 类型：边界
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：无。
- 步骤：1) POST `{}`。 2) POST `{refCode:"@"}`。
- 预期结果：1 返回 400 `No refCode provided.`；2 返回 400 `Invalid code format.`；`traffic_clicks` 不新增。
- 自动化建议：SQL 计数。

### CLICK-002 未知码 404
- 优先级：P1
- 类型：异常
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：`ZZZ-UNKNOWN` 不存在。
- 步骤：1) POST `{refCode:"ZZZ-UNKNOWN"}`。
- 预期结果：404 `Invalid referral code.`；无写入。
- 自动化建议：断言 404。

### CLICK-003 子码命中记录 campaign_code
- 优先级：P0
- 类型：功能
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：子码 `ACME-SUMMER` 属于伙伴 P。
- 步骤：1) POST `{refCode:"acme-summer"}`（小写）。 2) 查 `traffic_clicks`。
- 预期结果：200 `{success:true, message:"Click tracked."}`；新增 1 行 `partner_id=P`、`campaign_code="ACME-SUMMER"`。
- 自动化建议：SQL 断言大小写归一后的值。

### CLICK-004 主码兜底记录
- 优先级：P1
- 类型：功能
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：`main_code="ACME"` 无同名子码。
- 步骤：1) POST `{refCode:"ACME"}`。 2) 查库。
- 预期结果：200；新增行 `campaign_code` 为空或等于 `ACME`（按实现，待确认唯一取值），`partner_id` 正确。
- 自动化建议：断言 partner_id 与 campaign_code 实测值。

### CLICK-005 同一访客重复点击不去重
- 优先级：P2
- 类型：数据一致性
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：同一 IP/UA。
- 步骤：1) 用相同 refCode 连续 POST 3 次。
- 预期结果：`traffic_clicks` 新增 3 行；dashboard `totalClicks` 增加 3。
- 自动化建议：SQL 计数差为 3。

### CLICK-006 IP 回退与 UA 截断
- 优先级：P2
- 类型：边界
- 涉及代码：functions/api/partner/track-click.js
- 前置条件：分别构造只有 `X-Forwarded-For`、两者皆无、UA 300 字符的请求。
- 步骤：1) 三次 POST。 2) 查三行。
- 预期结果：`visitor_ip` 分别为 XFF 值、`127.0.0.1`；UA 字段长度 255（被截断）。
- 自动化建议：SQL 断言 `LENGTH(user_agent)=255`。

---

## 11. 前端流程（UI）

行为说明：结账页从 `localStorage.pepmake_ref` 预填推荐码，预填后输入框禁用；勾选使用 store credit 时若已有推荐码或已应用优惠码，会提示并移除 `pepmake_ref`，同时禁用输入框。提交前先 `PATCH /api/cart/sync`（409 重试一次），再 `POST /api/checkout/submit`。支付使用 iframe 模态并每 5 秒轮询 `/api/checkout/status`。运费档位由 `shippingSelection(rate, preferredId)` 决定选中项。

### UI-001 推荐码从 localStorage 预填并锁定
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：`localStorage.pepmake_ref="ACME-SUMMER"`。
- 步骤：1) 打开 `/checkout`。 2) 观察推荐码输入框。
- 预期结果：输入框值为 `ACME-SUMMER`，`disabled` 为 true；提交时请求体 `referrerCode="ACME-SUMMER"`。
- 自动化建议：playwright `toHaveValue` + `toBeDisabled`；拦截请求断言字段。

### UI-002 勾选 credit 移除推荐码并禁用输入
- 优先级：P0
- 类型：功能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：已预填推荐码，页面显示 credit 选项。
- 步骤：1) 勾选 use credit。 2) 检查 localStorage 与输入框。 3) 取消勾选。
- 预期结果：勾选后 `localStorage.pepmake_ref` 被删除、输入框 `disabled` 且出现互斥提示；取消勾选后输入框可编辑，但 `pepmake_ref` 不会自动恢复。
- 自动化建议：`localStorage.getItem` 断言 null；`toBeDisabled/toBeEnabled`。

### UI-003 购物车同步 409 只重试一次
- 优先级：P1
- 类型：数据一致性
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：mock `/api/cart/sync` 第一次返回 409。
- 步骤：1) 点击提交。 2) 统计 sync 请求次数。
- 预期结果：sync 被调用 2 次（首次 409 + 一次重试），随后 submit 被调用 1 次；不会无限重试。
- 自动化建议：playwright route 计数断言 2/1。

### UI-004 订单已保存但无支付链接时展示客服入口
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：mock submit 返回 `{success:false, orderSaved:true, orderNumber:"PM-AAAA1111", finalTotal:210}`。
- 步骤：1) 提交订单。 2) 观察 UI。
- 预期结果：显示订单号 `PM-AAAA1111` 与客服联系方式（WhatsApp/Telegram 链接），不显示支付 iframe；不重复提交。
- 自动化建议：断言文本含订单号与 `wa.me`/`t.me` 链接。

### UI-005 支付 iframe 轮询间隔 5 秒
- 优先级：P2
- 类型：性能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：submit 返回有效 payLink。
- 步骤：1) 打开支付模态。 2) 记录 15 秒内 `/api/checkout/status` 请求时间戳。
- 预期结果：约每 5000ms 一次（15 秒内 3 次左右）；状态变 Paid 后停止轮询并展示成功页。
- 自动化建议：playwright 记录请求时间差，断言 4500–6000ms。

### UI-006 支付回跳与本地记录
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Checkout.jsx
- 前置条件：访问 `/checkout?status=return&orderId=PM-AAAA1111&accessToken=tok`。
- 步骤：1) 打开该 URL。 2) 检查 localStorage 与请求。
- 预期结果：页面调用 `GET /api/checkout/status` 并写入 `pepmake_last_paid={orderId,accessToken,amount}`；展示已支付状态，不清空订单号。
- 自动化建议：断言 localStorage 键值。

### UI-007 运费档位选择优先级
- 优先级：P0
- 类型：功能
- 涉及代码：src/lib/shippingSelection.js
- 前置条件：options=[A(cardKey=a),B(cardKey=b,available:false),C]，`recommendedServiceId=C.id`。
- 步骤：1) `shippingSelection(rate,null)`。 2) `shippingSelection(rate,"b")`。 3) `shippingSelection(rate,"a")`。 4) 空 options。
- 预期结果：1 选中 C（跳过停用 B）；2 选中 B（停用档按 preferredId 仍可定位，待确认是否符合预期）；3 选中 A；4 返回 `selected=null` 且不抛错。
- 自动化建议：vitest 单测四种入参。

### UI-008 无可用档位时禁用支付
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/Checkout.jsx、src/lib/shippingSelection.js
- 前置条件：rates 返回 `options:[]` 或 `manualQuote:true`。
- 步骤：1) 进入结账页。 2) 观察按钮。
- 预期结果：运费显示为「待报价/联系客服」，支付按钮禁用；不发送 submit 请求。
- 自动化建议：playwright 断言按钮 disabled 与提示文案。

### UI-009 分销登录写入本地存储并在登出清除
- 优先级：P1
- 类型：功能
- 涉及代码：src/pages/Affiliate.jsx
- 前置条件：有效伙伴账号。
- 步骤：1) 登录。 2) 检查 localStorage。 3) 登出。
- 预期结果：登录后 `pepmake_partner_session=<token>`、`pepmake_partner_code=<mainCode>`；登出请求 `/api/partner/logout` 后两键均被移除。
- 自动化建议：断言键存在/缺失。

### UI-010 子码费率表单校验与独立输入
- 优先级：P1
- 类型：边界
- 涉及代码：src/pages/Affiliate.jsx、src/pages/PartnerSignup.jsx
- 前置条件：`siteConfig.maxTotalAllocation=0.15`。
- 步骤：1) 在 `#rate-discount` 填 0.1、`#rate-commission` 填 0.06 提交。 2) 填 0.05/0.05。 3) 注册页密码填 5 位提交。
- 预期结果：1 前端阻止提交并提示合计超限（不发请求）；2 发出 POST `/api/partner/codes`；3 浏览器原生校验阻止提交（`minLength=6`）。
- 自动化建议：断言请求数 0/1；`checkValidity()`。

---

## 12. 规则单测（TEST）

行为说明：`tests/partner-rules.test.mjs` 与 `tests/partner-wiring.test.mjs` 使用 `node:test`，前者验证纯函数规则，后者以源码文本断言关键调用顺序与字段存在性，防止回归时绕过 creditGuard 或丢失佣金字段。

### TEST-001 规则函数单元断言
- 优先级：P0
- 类型：功能
- 涉及代码：tests/partner-rules.test.mjs、functions/_utils/partner-rules.js
- 前置条件：`node --test tests/partner-rules.test.mjs`。
- 步骤：1) 执行测试。 2) 检查 12 条断言。
- 预期结果：全部通过；覆盖 `normalizeEmail` 大小写/空值、`clampRate` 0.1/0.5→0.2/-1/非数字、`selfReferralReason` 邮箱与电话、`decideReferralRates` 三态、`creditGuard` 互斥与全价放行。
- 自动化建议：CI 中 `node --test tests/*.test.mjs`，断言 exit code 0。

### TEST-002 接线断言防止绕过 creditGuard
- 优先级：P0
- 类型：功能
- 涉及代码：tests/partner-wiring.test.mjs、functions/_utils/checkout-service.js
- 前置条件：源码未被改动。
- 步骤：1) 执行测试。 2) 人为删除 `creditGuard(` 调用后重跑。
- 预期结果：原始代码通过；删除后测试失败（断言 creditGuard 在 applyPartnerCredit 之前且使用 `authenticatePartnerSession`、文件不含 `verifyToken(`）。
- 自动化建议：纳入 CI，失败即阻断合并。

### TEST-003 佣金与折扣字段必须落库
- 优先级：P1
- 类型：数据一致性
- 涉及代码：tests/partner-wiring.test.mjs、sql/migrate-partner-antiabuse.sql
- 前置条件：迁移脚本已执行。
- 步骤：1) 执行测试。 2) 检查 `orders` 是否含 `discount_amount/partner_discount_rate/partner_commission_rate/self_referral_blocked/customer_ip`。
- 预期结果：测试通过；五列均存在（`PRAGMA table_info(orders)`）。
- 自动化建议：SQL `PRAGMA` 断言列名集合。

### TEST-004 前端互斥与展示断言
- 优先级：P2
- 类型：功能
- 涉及代码：tests/partner-wiring.test.mjs、src/pages/Checkout.jsx、src/pages/Affiliate.jsx
- 前置条件：源码未改动。
- 步骤：1) 执行测试。 2) 检查断言覆盖 `setUseCredit(checked)`、`localStorage.removeItem('pepmake_ref')`、`disabled={isRefPreFilled || useCredit}`、`o.commissionBlocked`、`commissionRate * 100`。
- 预期结果：测试通过；若删除对应的 UI 互斥代码，测试失败。
- 自动化建议：CI 执行；作为 UI 行为的静态护栏。


