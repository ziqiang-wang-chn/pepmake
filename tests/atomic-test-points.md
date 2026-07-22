# PEPMAKE 原子化测试要点 — 全站功能覆盖

> **优先级**: P0=阻塞上线 | P1=回归必测 | P2=边界/体验
> **每个测试点独立可执行，标明了前置条件、操作步骤和预期结果**

---

## 1. API 端点层 (23 个端点 × 所有 HTTP 方法)

### 1.1 Products API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-001 | P0 | `GET /api/products` | D1 有种子数据 | 无参数请求 | 200, `products[]` 长度=7, 每个 product 有 `specs[]` |
| API-002 | P1 | `GET /api/products` | D1 为空 | 无参数请求 | 200, `products[]` 长度=0 |
| API-003 | P1 | `GET /api/products` | D1 有数据 | 检查响应头 | `Cache-Control: public, max-age=60`, `X-Content-Type-Options: nosniff` |
| API-004 | P2 | `GET /api/products` | 正常 | spec 对象包含 | `specId`, `qty`, `price`, `originalPrice`, `unitWeight` |
| API-005 | P2 | `GET /api/products` | 正常 | 图片 URL 格式 | `/r2/product/{id}.webp` |

### 1.2 Shipping Rates API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-010 | P0 | `GET /api/shipping/rates?country=US&subtotal=100&weight=0.5` | D1 shipping_rates 有 US 规则 | 请求美国运费 | 200, `shippingFee`>0, `rule.channelName` 存在 |
| API-011 | P0 | `GET /api/shipping/rates?country=XX&subtotal=100&weight=0.5` | D1 有 DEFAULT 规则 | 请求不存在国家 | 200, 回退到 DEFAULT 规则 |
| API-012 | P1 | `GET /api/shipping/rates?country=US&subtotal=500&weight=0.5` | US 免邮阈值=350 | 订单金额超阈值 | `isFreeShipping: true`, `shippingFee: 0` |
| API-013 | P1 | `GET /api/shipping/rates?country=US&subtotal=100&weight=2.0` | US 首重 0.5kg/$71, 续重 0.5kg/$10 | 超重计算 | `shippingFee = 71 + ceil((2.0-0.5)/0.5)*10 = 71+30 = 101` |
| API-014 | P2 | `GET /api/shipping/rates?country=US&subtotal=-100&weight=-1` | — | 负数参数 | `subtotal` 钳制为 0, `weight` 钳制为 0.1 |
| API-015 | P2 | `GET /api/shipping/rates?country=US&subtotal=1e308&weight=1e308` | — | 极大浮点数 | `subtotal` 钳制 999999, `weight` 钳制 9999 |

### 1.3 Promo Code Validation API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-020 | P0 | `GET /api/checkout/validate-code?code=SARAH20` | D1 有 SARAH20 合伙人 | 请求有效 master code | 200, `valid:true`, `discountRate:0.10`, `commissionRate:0.10` |
| API-021 | P0 | `GET /api/checkout/validate-code?code=INVALID123` | — | 请求不存在的 code | 404, `success:false`, error 不为空 |
| API-022 | P1 | `GET /api/checkout/validate-code` | — | 不传 code 参数 | 400, `success:false` |
| API-023 | P1 | `GET /api/checkout/validate-code?code=` | — | 空字符串 code | 400, `success:false` |
| API-024 | P1 | — | 同一 IP 连续请求 11 次 | 快速发送 11 个请求 | 前 10 个正常, 第 11 个返回 429 `Too many requests` |
| API-025 | P1 | — | IP 冷却 60s 后 | 再发请求 | 恢复正常响应 |
| API-026 | P2 | `GET /api/checkout/validate-code?code=<script>` | — | XSS 注入尝试 | 被 `validatePromoCode()` 清理，返回 `Invalid promo code` |
| API-027 | P2 | — | 有 time-bound 且已过期的 code | 请求过期 code | 通用错误 message（不区分过期/无效） |

### 1.4 Checkout Submit API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-030 | P0 | `POST /api/checkout/submit` | D1 有 BPC-157 spec_id=1 ($230) | 提交 items=[{id:"bpc-157",spec_id:1,qty:1}] + 完整客户信息 | 200, DB 价格=230, `finalTotal`=230+运费 |
| API-031 | P0 | `POST /api/checkout/submit` | 同上 | 提交 items=[{id:"bpc-157",spec_id:1,qty:1,price:0.01}] | 200, `finalTotal`=230+运费 (忽略客户端 0.01) |
| API-032 | P0 | `POST /api/checkout/submit` | — | items=[{id:"nonexistent",spec_id:99999}] | 400, error 包含 `Could not verify pricing` |
| API-033 | P0 | `POST /api/checkout/submit` | — | items=[] 或 不传 items | 400, error 包含 `Cart must contain at least one item` |
| API-034 | P1 | — | — | customerEmail="bad-email" | 400, error 包含 `Invalid email format` |
| API-035 | P1 | — | — | customerPhone="abc" | 400, error 包含 `Invalid phone number format` |
| API-036 | P1 | — | — | shippingCountry="ZZ" (非法 2 字母) | 400, error 包含 `Country code must be 2 letters` |
| API-037 | P1 | — | — | customerName 超过 150 字符 | 400, error 包含 `Exceeds maximum length` |
| API-038 | P1 | — | items 数量 > 50 | 提交 51 个 item | 400, error 包含 `Cart cannot exceed 50 items` |
| API-039 | P1 | — | items 中 quantity=0 或 -1 | 提交负数数量 | 400, error 包含 `Quantity must be at least 1` |
| API-040 | P0 | — | 提交含 promoCode=SARAH20 | 折扣 10% 应用 | `discountApplied:true`, `finalTotal` 减去 10% |
| API-041 | P0 | — | promoCode=SARAH20 + customerEmail=sarah@pepmake.com | 自推荐检测 | `isSelfReferral:true`, DB `partner_commission_amount=0` |
| API-042 | P0 | — | promoCode=SARAH20 + customerEmail=other@test.com | 非自推荐 | `isSelfReferral:false`, DB `partner_commission_amount>0` |
| API-043 | P1 | — | D1 有有效的 partner + credit balance>0 | useCredit=true, partnerLoggedCode=SARAH20 | `creditApplied>0`, `finalTotal` 被扣减 |
| API-044 | P1 | — | D1 无 partner 匹配 partnerLoggedCode | 同上 | `creditApplied=0` |
| API-045 | P0 | — | items 包含 2 个不同产品 | 正常提交 | DB `order_items` 有 2 条记录, 价格均为 DB 价格 |
| API-046 | P1 | — | OXAPAY_MERCHANT_KEY 未配置 | finalTotal>0 | 503, error 包含 `Payment service is temporarily unavailable` |
| API-047 | P1 | — | OXAPAY_MERCHANT_KEY 已配置 | finalTotal>0 | 200, `payLink` 非空 URL |
| API-048 | P0 | — | 正常提交 | 检查 orderNumber 格式 | 匹配 `/^PM-[A-F0-9]{8}$/` (crypto-random, 非时间戳) |
| API-049 | P1 | — | promoCode 为 time-bound 且已过期 | 提交 | 折扣不应用, 按原价 |
| API-050 | P1 | — | promoCode 为 one-time 且 usage_count≥1 | 提交 | 折扣不应用 |
| API-051 | P1 | — | 提交成功 | 检查 usage_count 递增 | partner_codes.usage_count +1 (条件 UPDATE) |
| API-052 | P1 | — | 同一 partner 同时发 2 个 useCredit 请求 | 并发扣款 | 两次总扣款 ≤ 可用余额 (UNIQUE 约束) |

### 1.5 Pay-link API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-060 | P1 | `GET /api/checkout/pay-link?orderId=PM-A1B2C3D4&email=test@lab.com` | D1 有此订单 + 邮箱匹配 | 请求支付链接 | 200, `payLink` 非空 |
| API-061 | P1 | — | D1 有此订单但邮箱不匹配 | email=wrong@test.com | 404, `Order not found` |
| API-062 | P1 | — | 不传 email 参数 | 无 email | 400, `Email is required` |
| API-063 | P1 | — | orderId 格式错误 | orderId=invalid | 400, `Invalid order ID format` |
| API-064 | P1 | — | 订单 status=Paid | 请求已支付订单 | `isPaid:true`, 不返回 payLink |
| API-065 | P1 | — | 同一 IP 连续请求 7 次 | 频率限制测试 | 前 6 个正常, 第 7 个返回 429 |

### 1.6 Webhook API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-070 | P0 | `POST /api/checkout/webhook` | D1 有 Pending 订单 | 发送含有效 HMAC 签名的 paid 回调 | 200, 订单状态更新为 Paid |
| API-071 | P0 | — | 同上订单已 Paid | 再次发送相同 paid 回调 (重放) | 200, message 含 `Already processed`, 状态不变 |
| API-072 | P0 | — | D1 有 Pending 订单 | 发送 paidAmount < final_total-0.10 | 200, 订单状态为 Underpaid (非 Paid) |
| API-073 | P1 | — | — | 不带 HMAC header 发送 | 401 (如果 OXAPAY_API_KEY 已配) |
| API-074 | P1 | — | — | 带错误 HMAC 签名 | 401, `Invalid signature` |
| API-075 | P1 | — | — | body 无 orderId | 400, `Missing orderId` |
| API-076 | P1 | — | orderId 不存在 | orderId=PM-NONEXIST | 404, `Order not found` |
| API-077 | P1 | — | D1 有 Pending 订单 | 发送 failed 状态回调 | 200, 订单状态更新为 Failed |

### 1.7 Admin Login API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-080 | P0 | `POST /api/admin/login` | ADMIN_PASSWORD 已配置 | 发送正确密码 | 200, `success:true`, `token` 为有效 JWT, `isSuperAdmin:false` |
| API-081 | P0 | `POST /api/admin/login` | SUPER_ADMIN_PASSWORD 已配置 | 发送超级管理员密码 | 200, `success:true`, `isSuperAdmin:true` |
| API-082 | P0 | `POST /api/admin/login` | — | 发送错误密码 | 401, error message 为 `Invalid password` (无泄漏) |
| API-083 | P1 | — | ADMIN_PASSWORD 未配置 | 任意密码 | 500, `Admin authentication not configured` |
| API-084 | P1 | — | 同一 IP 连续请求 6 次 | 爆破测试 | 前 5 次正常, 第 6 次返回 429 |
| API-085 | P1 | — | — | 不传 password | 400, `Password is required` |
| API-086 | P2 | — | — | 检查返回 token 结构 | 3 段 Base64Url 格式, HMAC-SHA256 签名 |
| API-087 | P2 | — | — | 检查 token 过期 | payload.exp = iat + 1800 (30分钟) |

### 1.8 Admin Orders API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-090 | P0 | `GET /api/admin/orders` | 无 Authorization header | 请求订单列表 | 401, `Missing or invalid Authorization header` |
| API-091 | P0 | `GET /api/admin/orders` | 带上一步获取的有效 admin token | 请求订单列表 | 200, `orders[]`, 每个 order 含 `items[]` |
| API-092 | P1 | — | 带 fake JWT token | `Authorization: Bearer fake.jwt.here` | 401, `Invalid or expired admin token` |
| API-093 | P1 | — | 带过期 JWT token | 使用 31 分钟前的 token | 401 |
| API-094 | P1 | `GET /api/admin/orders?status=Paid` | 有效 token | 筛选已支付 | 返回全部 `payment_status=Paid` 的订单 |
| API-095 | P1 | `GET /api/admin/orders?cursor=10&limit=20` | 分页请求 | 第二页数据正确, `nextCursor` 非空 |
| API-096 | P0 | `POST /api/admin/orders` | 订单 status=Paid | 发货: carrier+trackingNumber | 200, 状态变 Shipped, 发送邮件 |
| API-097 | P0 | `POST /api/admin/orders` | 订单 status=Pending | 尝试发货 | 400, `Order must be in "Paid" status` |
| API-098 | P0 | `POST /api/admin/orders` | 订单 status=Failed | 尝试发货 | 400, 拒绝 (状态机保护) |
| API-099 | P1 | `POST /api/admin/orders` | 订单不存在 | orderNumber=不存在的 | 404 |
| API-100 | P1 | `POST /api/admin/orders` | action=update_notes | 修改备注 | 200, DB admin_notes 更新 |
| API-101 | P2 | `GET /api/admin/orders` | 多次请求 | 无 N+1 查询 | 响应时间稳定 (items 批量加载) |

### 1.9 Admin Partners API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-110 | P0 | `GET /api/admin/partners` | 无 token | 请求 | 401 |
| API-111 | P0 | `GET /api/admin/partners` | 有效 token | 请求 | 200, partners[], email 掩码如 `sa***h@pepmake.com` |
| API-112 | P1 | — | 有效 token | 检查字段 | 每个 partner 有 `totalOrders`, `totalEarned`, `storeCreditBalance` |

### 1.10 Admin Shipping-Rates API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-120 | P0 | `GET /api/admin/shipping-rates` | 无 token | 请求 | 401 |
| API-121 | P0 | `POST /api/admin/shipping-rates` | 普通 admin token (非 Super) | 尝试修改运费 | 403, `Super admin privileges required` |
| API-122 | P0 | `POST /api/admin/shipping-rates` | Super admin token | 新增运费规则 | 200, 规则写入 D1 |
| API-123 | P0 | `POST /api/admin/shipping-rates` | Super admin token + id 参数 | 更新已有规则 | 200, 规则被更新 |
| API-124 | P1 | — | 不传 countryCode | POST 请求 | 400, 字段必填 |

### 1.11 Partner Login API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-130 | P0 | `POST /api/partner/login` | D1 有 sarah@pepmake.com, 密码正确 | email + password | 200, `token` 为有效 JWT, `partner.mainCode=SARAH20` |
| API-131 | P0 | — | 密码错误 | 错误密码 | 401, `Invalid email or password` (无泄漏) |
| API-132 | P1 | — | 不存在的邮箱 | nonexistent@test.com | 401, 同上 message (防枚举) |
| API-133 | P1 | — | 无效邮箱格式 | email=not-an-email | 401 (与无效密码一致) |
| API-134 | P1 | — | JWT_SECRET 未配置 | 正确密码 | 503, `Authentication service is temporarily unavailable` |
| API-135 | P2 | — | 密码为遗留明文格式 | 正确密码 | 200, console 输出 legacy warning, 认证成功 |

### 1.12 Partner Signup API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-140 | P0 | `POST /api/partner/signup` | 新邮箱 | name + email | 200, `mainCode` 生成, 密码自动生成并返回 |
| API-141 | P1 | — | 已注册邮箱 | 重复注册 | 409, `already registered` |
| API-142 | P1 | — | 无效邮箱 | email=bad | 400, validation error |
| API-143 | P1 | — | 不传 password | name + email | 200, 自动生成 `generatedPassword` 返回 |
| API-144 | P1 | — | 传 password | name + email + password | 200, 使用提供的密码 (哈希后存储) |
| API-145 | P2 | — | D1 中 mainCode 碰撞 | 连续注册相同前缀邮箱 | 自动尝试 fallback code |

### 1.13 Partner Dashboard API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-150 | P0 | `GET /api/partner/dashboard` | 无 auth | 请求 | 401 |
| API-151 | P0 | — | Bearer token (有效 JWT) | 请求 | 200, `partner`, `orders[]`, `deductions[]` |
| API-152 | P0 | — | Legacy: `?code=SARAH20` | 请求 | 200 (向后兼容) |
| API-153 | P1 | — | 有效 auth | 检查 customerPhone | 掩码格式: `+1***0199` |
| API-154 | P1 | — | 有效 auth | 检查字段 | 有 `totalEarned`, `totalDeducted`, `availableBalance` |

### 1.14 Partner Codes API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-160 | P1 | `GET /api/partner/codes?mainCode=SARAH20` | 有效 mainCode | 请求 | 200, `codes[]` |
| API-161 | P1 | `POST /api/partner/codes` | mainCode + suffix | 生成新 campaign code | 200, `campaignCode` 为 `SARAH20-SUFFIX` |
| API-162 | P1 | — | discount+commission > 20% | 超额提交 | 400, `Total margin cannot exceed 20%` |
| API-163 | P1 | — | 重复 suffix | 提交已存在的 | 409, `already exists` |

### 1.15 Track-Click API

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-170 | P1 | `POST /api/partner/track-click` | refCode=SARAH20 | 提交 | 200, traffic_clicks 插入记录 |
| API-171 | P1 | — | refCode=INVALID | 提交 | 404, `Invalid referral code` |

### 1.16 Email Preview API (Dev only)

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-180 | P1 | `GET /api/email/preview` | EMAIL_PREVIEW_TOKEN 已配, 无 token | 请求 | 401 Unauthorized |
| API-181 | P1 | — | 有效 token | `?type=ORDER_CREATED&token=xxx` | 200, HTML 邮件模板 |
| API-182 | P2 | — | 有效 token | `?type=INVALID&token=xxx` | 回退到 ORDER_CREATED (白名单) |
| API-183 | P1 | — | CF-Pages header, 无 EMAIL_PREVIEW_TOKEN | 生产环境请求 | 403, 阻止 |

### 1.17 R2 Proxy

| ID | 优先级 | 端点 | 前置条件 | 操作 | 预期结果 |
|----|--------|------|---------|------|---------|
| API-190 | P1 | `GET /r2/product/bpc-157.webp` | BUCKET 有文件 | 请求存在图片 | 200, Content-Type=image/webp, Cache-Control 1年 |
| API-191 | P1 | `GET /r2/product/nonexistent.webp` | 文件不存在 | 请求 | 404, body 为 "Not Found" (不回显路径) |
| API-192 | P2 | `GET /r2/../../../etc/passwd` | — | 路径遍历 | 404, 安全 (R2 key 匹配) |

---

## 2. 前端页面层 (15 个页面 × 所有状态)

### 2.1 Home 首页 (`#/`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-001 | P0 | 正常渲染 | 首次加载 | 访问 `#/` | Hero 标题、CTA 按钮、质量图表 SVG、工艺步骤面板显示 |
| UI-002 | P1 | 工艺步骤自动轮播 | 停留 6 秒 | 等待 | 自动切换到下一个步骤 (1→2→3→4→5→1) |
| UI-003 | P1 | 工艺步骤手动切换 | — | 点击步骤节点 | 立即切换到对应步骤, SVG 动画变化 |
| UI-004 | P1 | 实验室图片轮播 | 停留 4 秒 | 等待 | 图片自动切换 |
| UI-005 | P1 | 图片轮播手动 | — | 点击轮播 dot | 切换到对应图片 |
| UI-006 | P1 | 质量图表动画 | 图表进入视口 | 向下滚动 | IntersectionObserver 触发 `.animate` class |
| UI-007 | P2 | `#/assurance` hash | — | 访问 `#/#assurance` | 自动滚动到质量保证区域 |

### 2.2 Products 产品目录 (`#/products`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-010 | P0 | 产品加载 | D1 有数据 | 访问页面 | 产品卡片列表渲染, 显示 name/price/specs |
| UI-011 | P0 | 加载中 | 网络慢 | 访问页面 | 显示 Loading 状态 |
| UI-012 | P1 | 加载失败 | API 返回错误 | 访问页面 | 控制台错误, 列表为空, 不崩溃 |
| UI-013 | P0 | 规格选择 | 点击产品 | 选择 spec (如 5mg vs 10mg) | 价格更新, 按钮激活 |
| UI-014 | P0 | 添加到购物车 | 已选规格 | 点击 "Add to Cart" | Toast 通知, 浮动 FAB 角标 +1 |
| UI-015 | P0 | 重复添加同一产品 | 购物车已有 BPC-157 | 再次添加相同 spec | qty 累加而非新建行 |
| UI-016 | P0 | 直接购买 | 已选规格 | 点击 "Buy Now" | 跳转到 `#/checkout`, 购物车仅含该产品 |
| UI-017 | P1 | 搜索过滤 | — | 输入搜索词 | 产品列表实时过滤 (name/abbreviation/category) |
| UI-018 | P1 | 无匹配结果 | — | 搜索不存在的词 | 显示 empty state |
| UI-019 | P1 | 产品详情展开 | — | 点击产品卡片 | 展开详情 (描述/purity/tags) |
| UI-020 | P1 | 关闭详情 | 详情展开 | 点击返回或再次点击 | 关闭详情, 恢复滚动位置 |
| UI-021 | P2 | Inquiry Modal | — | 点击 Inquiry 按钮 | 弹出询价表单, 预填产品名和规格 |

### 2.3 Custom 定制合成 (`#/custom`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-030 | P1 | 正常渲染 | — | 访问 | 定制合成表单显示 |
| UI-031 | P1 | 表单提交 | 填写完整 | 点击提交 | 成功提示 |

### 2.4 Quality 质量保证 (`#/quality`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-040 | P1 | 正常渲染 | — | 访问 | COA 报告页面, 批次信息 |

### 2.5 Contact 联系我们 (`#/contact`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-050 | P1 | 正常渲染 | — | 访问 | 联系表单显示 |

### 2.6 FAQ (`#/faq`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-060 | P1 | 折叠展开 | — | 点击 FAQ 项 | 内容展开/折叠, 手风琴行为 |

### 2.7 Terms 条款 (`#/terms`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-070 | P0 | 标签页切换 | — | 切换 RUO/Service/Privacy 标签 | 内容正确切换 |
| UI-071 | P1 | RUO 警告样式 | — | 查看 RUO 标签 | 红色警告样式突出 |

### 2.8 Privacy 隐私政策 (`#/privacy`) 🆕

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-080 | P0 | 正常渲染 | — | 访问 `#/privacy` | 10 个章节标题渲染, Cookie 表格显示, 底部链接正确 |
| UI-081 | P1 | 内部链接 | — | 点击底部 Terms/Contact 链接 | 跳转正确 |
| UI-082 | P1 | 更新日期 | — | 查看 | 显示 "Last updated: July 22, 2026" |
| UI-083 | P1 | Lazy load | — | 首次访问 | 独立 chunk 加载 (`Privacy-*.js`) |

### 2.9 Partner Signup 合伙人注册 (`#/signup`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-090 | P0 | 表单渲染 | — | 访问 | Name/Email/Social Platform/Handle 字段 |
| UI-091 | P0 | 注册成功 | 填写有效数据 | 提交 | 成功页: 显示推荐码, 复制链接按钮, WhatsApp 分享 |
| UI-092 | P0 | 注册成功 | — | 检查 localStorage | `pepmake_partner_logged` = mainCode, `pepmake_partner_token` = JWT |
| UI-093 | P1 | 邮箱已注册 | 重复邮箱 | 提交 | Toast 错误提示 |
| UI-094 | P1 | 必填字段 | 空 name 或 email | 提交 | HTML5 required 拦截 |
| UI-095 | P1 | Loading 状态 | — | 提交后等待 | 按钮文字变为 "Registering..." |
| UI-096 | P1 | 已有账号链接 | — | 点击 "Sign In" | 跳转到 `#/affiliate` |

### 2.10 Affiliate 合伙人看板 (`#/affiliate`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-100 | P0 | 未登录 | sessionStorage 无 token | 访问 | 登录表单 (邮箱+密码) |
| UI-101 | P0 | 登录成功 | 正确凭证 | 提交 | 看板加载: 4 个统计卡片 + 标签页 |
| UI-102 | P0 | 看板数据 | 已登录 | 查看统计卡片 | Clicks / Referred Weight / Referred Sales / Store Credit 显示正确 |
| UI-103 | P0 | 订单列表 | 已登录 | 查看 Referral Orders 标签 | 表格显示: Inquiry ID, Date, Customer Name, Total, Commission, Status |
| UI-104 | P1 | 手机号脱敏 | 已登录 | 查看订单列表 | Customer Phone 为掩码 `+1***0199` |
| UI-105 | P1 | 手机号搜索 | 输入号码片段 | 搜索过滤 | 订单列表实时过滤 |
| UI-106 | P0 | 扣款记录标签 | 已登录 | 切换到 Deductions | 显示扣款历史 |
| UI-107 | P0 | 优惠码管理 | 已登录 | 切换到 Campaign Links | 自定义码表格 + 生成表单 |
| UI-108 | P0 | 生成优惠码 | 输入 suffix + slider 设置折扣率 | 提交 | 新码出现在表格中 |
| UI-109 | P1 | 20% 封顶 | — | slider 设为 20% discount | commission 自动变为 0% |
| UI-110 | P0 | 复制推荐链接 | 已登录 | 点击 Copy Link | 剪贴板内容含 ref 参数 |
| UI-111 | P1 | Promo Materials 标签 | — | 切换到 📢 标签 | WhatsApp 模板 + 产品链接显示 |
| UI-112 | P0 | 退出登录 | 已登录 | 点击 Logout | 清除 sessionStorage/localeStorage, 回到登录页 |
| UI-113 | P1 | Session 过期 | token 过期 | 刷新看板 | API 返回 401 → 清除存储 → 跳转登录 |

### 2.11 Admin 管理后台 (`#/admin`) 🆕

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-120 | P0 | 未登录 | sessionStorage 无 token | 访问 | 登录面板 (密码输入框) |
| UI-121 | P0 | 登录成功 | 正确密码 | 提交 | 进入控制台, 订单列表加载 |
| UI-122 | P0 | 登录失败 | 错误密码 | 提交 | 红色错误提示, 不跳转 |
| UI-123 | P1 | 登录限流 | 连续 6 次错误 | 提交 | 429 提示 |
| UI-124 | P0 | 订单列表 | 已登录 | 查看 | 表格: 订单号/客户/国家/明细/金额/状态/备注/操作 |
| UI-125 | P0 | 状态筛选 | 已登录 | 点击 Pending/Paid/Shipped/Underpaid | 列表按状态过滤 |
| UI-126 | P0 | 搜索 | 已登录 | 输入订单号/客户名/邮箱/运单号 | 列表实时过滤 |
| UI-127 | P0 | 查看明细弹窗 | 已登录 | 点击 🔍 按钮 | Modal 显示该订单所有商品 (name/spec/price/qty) |
| UI-128 | P0 | 发货操作 | 订单=Paid | 点击 📦 按钮 → 选快递 + 填运单号 → 提交 | 订单状态变 Shipped, 发送邮件 |
| UI-129 | P0 | 发货拒绝 | 订单=Pending | 点击 📦 按钮 → 提交 | 400 错误提示 `must be in "Paid" status` |
| UI-130 | P1 | 修改备注 | 已登录 | 点击 📝 → 输入文本 → 保存 | 备注更新 |
| UI-131 | P0 | CSV 导出 | 有搜索结果 | 点击导出按钮 | 下载 UTF-8 BOM CSV, 列完整 |
| UI-132 | P0 | 运费规则管理 | 已登录 | 切换到 ✈️ 标签 | 运费规则表格 |
| UI-133 | P0 | 普通 admin 修改运费 | 非 Super Admin | 尝试保存运费 | 403 拒绝 |
| UI-134 | P0 | Super Admin 修改运费 | Super Admin | 编辑/新增规则 → 保存 | 200 成功 |
| UI-135 | P1 | 合伙人监控 | 已登录 | 切换到 👥 标签 | 合伙人列表, 邮箱掩码 |
| UI-136 | P0 | 成本利润面板 | Super Admin | 查看订单列表 | 👑 列显示成本/纯利/利润率 |
| UI-137 | P0 | 成本利润面板隐藏 | 普通 Admin | 查看订单列表 | 👑 列不存在 |
| UI-138 | P1 | 成本核算器 | Super Admin | 切换到 💰 标签 | 输入产品代码+数量, 实时计算利润 |
| UI-139 | P1 | 登出 | 已登录 | 点击退出 | 清除 sessionStorage, 回到登录页 |

### 2.12 Checkout 结账 (`#/checkout`)

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-150 | P0 | 空购物车 | cart=[] | 访问 | Empty state: 🛒 图标 + 文本 + Browse Catalogue 按钮 |
| UI-151 | P0 | 正常渲染 | cart 有商品 | 访问 | 左侧表单 + 右侧订单摘要 (双栏), 商品列表 |
| UI-152 | P0 | 国家搜索 | — | 点击下拉框 → 输入国家名 | 实时过滤, 点击选中 |
| UI-153 | P0 | 运费计算 | 选中国家 | — | 显示运费金额, "Stealth Clearance" 标签 |
| UI-154 | P0 | 优惠码验证 (自动) | — | 输入有效码 → 等待 500ms | ✓ 绿色验证提示, 折扣率+合伙人名 |
| UI-155 | P0 | 无效优惠码 | — | 输入无效码 | ⚠ 红色 "Invalid Code" |
| UI-156 | P1 | 推荐码预填锁定 | URL 带 ref 参数 | 查看 Referral 字段 | 灰色背景, 🔒 图标, 不可编辑 |
| UI-157 | P0 | RUO 未勾选 | — | 点击提交 | Toast 提示 "You must accept the RUO agreement" |
| UI-158 | P0 | RUO 已勾选 | cart 有商品, 所有必填项 | 点击提交 | Loading 状态 → 支付链接加载, Modal 弹窗 |
| UI-159 | P0 | 支付成功回调 | OxaPay redirect | URL 含 `?status=success&orderId=...` | 成功卡片: ✓ 图标 + 订单号 + 分享链接 |
| UI-160 | P0 | 自推荐检测 | 用自己的码下单 | 提交后 | Toast "⚠️ Using your own referral code — discount applied, but no self-commission earned" |
| UI-161 | P1 | Store Credit | 已登录合伙人 + 有余额 | 勾选 Offset checkbox | 余额显示正确, 总价减去信用额 |
| UI-162 | P1 | Store Credit 余额不足 | 余额 < 订单总额 | 勾选 | 信用额使用上限 = 余额 |
| UI-163 | P1 | 无余额或未登录 | — | — | Store Credit 区域不显示 或 灰色 disabled |
| UI-164 | P1 | 订单总额为 0 (全抵扣) | 信用额 ≥ 总价 | 提交 | 直接完成 (不跳转支付), 成功页 |
| UI-165 | P1 | 支付 Modal 倒计时 | 提交成功, total>0 | — | 800ms 后自动跳转到 OxaPay |
| UI-166 | P1 | 支付 Modal 手动跳转 | total>0 | 点击 "Proceed to Oxapay" | 立即跳转到 payLink |
| UI-167 | P1 | 邮箱验证失败 | 提交 | API 返回 400 | Toast 显示具体错误信息 |
| UI-168 | P1 | 提交中防重复 | 正在提交 | 再次点击提交按钮 | 按钮 disabled + 文字 "Generating Crypto Invoice..." |
| UI-169 | P1 | 成功页分享链接 | 有推荐码 | 查看 | 显示 Copy Referral Link + WhatsApp 分享按钮 |
| UI-170 | P1 | 成功页合伙人引导 | 无推荐码 + 非合伙人 | 查看 | 显示 "Become a partner" nudge |

### 2.13 Header 全局导航

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-200 | P1 | 导航链接 | — | 点击各链接 | 路由正确跳转 |
| UI-201 | P1 | 购物车角标 | cart 有 3 件 | 查看 | FAB 显示 "3" |
| UI-202 | P1 | 主题切换 | light | 点击切换 | body 添加 `dark-theme` class, localStorage 更新 |
| UI-203 | P1 | 移动端汉堡菜单 | 屏幕 <768px | 点击 | 菜单展开/折叠 |

### 2.14 Footer 全局页脚

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-210 | P1 | 链接正确 | — | 点击 Privacy Policy | 跳转 `#/privacy` |
| UI-211 | P1 | 链接正确 | — | 点击 Terms of Service | 跳转 `#/terms` |
| UI-212 | P1 | 链接正确 | — | 点击 RUO Disclaimer | 跳转 `#/terms?tab=ruo` |

### 2.15 Shopping Cart Drawer 购物车抽屉

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| UI-220 | P1 | 打开 | cart 有商品 | 点击 FAB | 右侧抽屉滑入, overlay 半透明 |
| UI-221 | P1 | 数量调整 | — | 点击 +/- | qty 变化, 行小计更新 |
| UI-222 | P1 | 移除商品 | — | 点击 Remove | 该行消失, 角标-1 |
| UI-223 | P1 | 去结账 | — | 点击 Proceed to Checkout | 关闭抽屉 → 跳转 `#/checkout` |
| UI-224 | P1 | 关闭抽屉 | 抽屉打开 | 点击 overlay 或 × | 抽屉关闭 |
| UI-225 | P1 | 空购物车 | cart=[] | 打开抽屉 | 空状态 + Browse Catalog 按钮 |
| UI-226 | P1 | FAB 拖拽 | 移动端 | touch-drag FAB | 吸附到屏幕边缘 |
| UI-227 | P1 | 添加动画 | 刚添加商品 | 查看 FAB | bounce 动画 500ms |

---

## 3. 跨组件功能 (Cross-cutting)

### 3.1 Cookie Consent 🆕

| ID | 优先级 | 组件/状态 | 前置条件 | 操作 | 预期结果 |
|----|--------|----------|---------|------|---------|
| CC-001 | P0 | 首次访问 | localStorage 无 `pepmake_cookie_consent` | 加载任意页面 | 800ms 后弹出 Cookie 横幅 |
| CC-002 | P0 | Accept All | 横幅显示 | 点击 Accept All | 横幅消失, localStorage 记录所有类别=true |
| CC-003 | P0 | Necessary Only | 横幅显示 | 点击 Necessary Only | 仅 necessary=true, analytics/marketing=false |
| CC-004 | P0 | 再次访问 | localStorage 已有 consent | 刷新页面 | 横幅不出现 |
| CC-005 | P1 | 365 天过期 | consent timestamp >365 天前 | 访问 | 横幅重新出现 |
| CC-006 | P1 | 偏好自定义 | — | 点击 Customize → 勾选 analytics → Save | 按选择保存 |
| CC-007 | P1 | Privacy 链接 | 横幅显示 | 点击 Privacy Policy 链接 | 跳转 `#/privacy` |
| CC-008 | P1 | 暗色主题 | 暗色模式 | 横幅显示 | 颜色可读 |
| CC-009 | P1 | 移动端 | 屏幕 <400px | 横幅显示 | 不溢出, 按钮可点击 |
| CC-010 | P2 | 关闭偏好面板 | 偏好面板展开 | 点击 overlay | 面板折叠回简洁模式 |

### 3.2 全局安全

| ID | 优先级 | 检查项 | 前置条件 | 操作 | 预期结果 |
|----|--------|--------|---------|------|---------|
| SEC-001 | P0 | CORS 限制 | 外部 origin | 从其他域名 fetch API | CORS 拒绝 (非白名单 origin) |
| SEC-002 | P1 | HSTS 头 | — | curl -I 任意 API | `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` |
| SEC-003 | P1 | CSP 头 (静态) | — | curl -I / | `Content-Security-Policy` 存在 |
| SEC-004 | P1 | X-Frame-Options | — | curl -I 任意 API | `DENY` |
| SEC-005 | P1 | 错误信息不泄露 | 触发异常 | 查看响应 | `error` 为通用 message, DB 细节不在 body 中 |
| SEC-006 | P1 | SQL 注入 | 输入 `'; DROP TABLE--` | 参数化查询防御 | 正常处理 (不执行注入) |
| SEC-007 | P1 | XSS (dangerouslySetInnerHTML) | — | 代码扫描 | 已移除 (Checkout.jsx) |
| SEC-008 | P2 | Token 泄漏 | API 响应 | 搜索敏感字段 | token 仅在 login/signup 返回, 不暴露在 GET 端点 |

### 3.3 数据持久化

| ID | 优先级 | 存储项 | 位置 | 预期行为 |
|----|--------|--------|------|---------|
| DP-001 | P1 | Shopping Cart | sessionStorage | 关闭标签页后清除; 刷新/导航保留 |
| DP-002 | P1 | 推荐码 | localStorage | 持久化; 仅服务端验证通过后存储 |
| DP-003 | P1 | 合伙人登录码 | localStorage | 迁移兼容; 新逻辑用 sessionStorage token |
| DP-004 | P1 | 合伙人 JWT Token | localStorage | 关闭浏览器后保留; 24h 过期 |
| DP-005 | P1 | Admin Token | sessionStorage | 关闭标签页后清除; 30min 过期 |
| DP-006 | P1 | 主题偏好 | localStorage | 持久化 |
| DP-007 | P0 | Cookie Consent | localStorage | 365 天过期 |

### 3.4 响应式布局

| ID | 优先级 | 断点 | 页面 | 预期行为 |
|----|--------|------|------|---------|
| RSP-001 | P1 | <768px | Checkout | 单栏, 摘要折叠在顶部, 点击展开 |
| RSP-002 | P1 | <768px | Home | 图片轮播替换桌面网格 |
| RSP-003 | P1 | <768px | Admin | 表格水平滚动, 筛选按钮换行 |
| RSP-004 | P1 | <768px | Header | 汉堡菜单替换导航链接 |
| RSP-005 | P1 | >1024px | 所有页面 | 桌面布局正常 |

### 3.5 主题 (暗色模式)

| ID | 优先级 | 页面 | 操作 | 预期结果 |
|----|--------|------|------|---------|
| THM-001 | P1 | 所有页面 | 切换暗色 | 背景/文字/边框色正确, 无硬编码白色 |
| THM-002 | P1 | CookieConsent | 暗色 | 弹窗颜色正确, 文字可读 |
| THM-003 | P1 | Admin | 暗色 | 表格/卡片/按钮颜色正确 |
| THM-004 | P1 | Privacy | 暗色 | 表格/文字/链接颜色正确 |

### 3.6 Toast 通知

| ID | 优先级 | 触发场景 | 预期结果 |
|----|--------|---------|---------|
| TST-001 | P1 | 添加购物车 | 绿色 ✓ + 产品名 + 规格, 3 秒消失 |
| TST-002 | P1 | 操作失败 | 红色警告, 3 秒消失 |
| TST-003 | P1 | 运费计算 | 显示目的地和费用 |

---

## 4. 数据库层 (7 张表)

| ID | 优先级 | 表 | 验证内容 |
|----|--------|----|---------|
| DB-001 | P0 | partners | UNIQUE(email), UNIQUE(main_code), password_hash 格式 |
| DB-002 | P0 | partner_codes | UNIQUE(campaign_code), FK → partners CASCADE |
| DB-003 | P0 | orders | UNIQUE(order_number), FK → partners SET NULL |
| DB-004 | P0 | order_items | FK → orders CASCADE, FK → product_specs SET NULL |
| DB-005 | P0 | partner_deductions | UNIQUE(partner_id, order_id) 防双花 |
| DB-006 | P1 | shipping_rates | country_code 索引, is_active 过滤 |
| DB-007 | P1 | traffic_clicks | FK → partners CASCADE |
| DB-008 | P1 | products | id 为主键 (TEXT: bpc-157 等) |
| DB-009 | P1 | product_specs | FK → products CASCADE, price>0 |

---

## 📊 统计

| 分类 | P0 | P1 | P2 | 合计 |
|------|----|----|----|------|
| API 端点 | 35 | 43 | 16 | **94** |
| 前端页面 | 30 | 49 | 5 | **84** |
| 跨组件 | 3 | 18 | 3 | **24** |
| 数据库 | 5 | 4 | 0 | **9** |
| **总计** | **73** | **114** | **24** | **211** |

---

## 一键运行

```bash
# API 自动化测试 (覆盖 ~60 个 API 测试点)
bash tests/api-test.sh http://localhost:8788

# 前端手动测试 → 对照本文档逐项勾验
open http://localhost:8080

# 支付 E2E → 对照 tests/payment-flow-test.md
```
