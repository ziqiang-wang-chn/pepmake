# PEPMAKE Partner 全链路自动化测试报告（2026-11-28）

站点 `https://pepmake.com` · 真实浏览器 Playwright（headless）· 全程无人工介入 · 测试数据均为 `e2e.*@example.com` 前缀

## 一句话结论

注册 → 登录 → 建码 → 带链接下单 → 折扣/佣金落库 → 面板展示这条主链路是通的；但**现在不能上线**，卡在自荐拦截失效（自买仍拿折扣）和码使用量在支付前就 +1 这两条规则漏洞上，另有结账页缺合伙人入口、分佣比例无法独立设置两个体验缺口。支付环节因 OxaPay 发票页的人机校验无法在无人值守浏览器内完成，按规则标 `BLOCKED`，未用改库冒充支付成功。

## 最紧急的问题

1. **P1 自荐只拦佣金、不拦折扣**：合伙人用自己的邮箱走自己的码下单，接口返回 `isSelfReferral:true`，但 `discountApplied:true`，subtotal 从 $39 降到 $35.1，实际付款额 $106.1（`PM-D0CD361A7CC2`）。规则要求“折扣 0、佣金 0 + `promoBlocked` 非空”，接口连 `promoBlocked` 字段都没返回，前端也照常显示 10% 折扣行。
2. **P2 码使用量在支付前就计数**：`E2EPAR82-E2EFM9N` 的 `usage_count=3`，而这三单（referred / self / alias）全部未支付且已 Expired。限次码会被弃单直接烧掉，也等于给外部提供“把对手限量码打空”的通道。
3. **P2 结账页没有 “Become a partner” CTA**：只有页脚 “Partner Program → /partner” 一个入口，与需求书 A2/A3 的预期不符（点击页脚链接落地的是登录/注册门户，不是专为结账场景设计的 CTA）。
4. **P2 分佣比例不可独立设置**：门户只有一个 “Margin Allocation (Total 15%)” 总分配滑杆，10% 折扣自动派生 5% 佣金（约 1:2 固定比例），合伙人无法自行设定“折扣多少 / 佣金多少”；`/api/admin/partners` 依旧只读，后台改费率无接口。
5. **P3 结账金额折行**：`Total Price: $141.` 与 `20` 被拆到两行（900px 视口即出现），脚本用文本正则抓金额直接抓空，也是之前审计报告里同一处布局问题的复现。

## 缺陷清单

| ID | 级别 | 现象 | 证据 | 影响 | 修复建议 | 验收标准 |
| --- | --- | --- | --- | --- | --- | --- |
| R5-01 | P1 | 自荐订单仍打 10% 折扣，仅佣金归零 | `PM-D0CD361A7CC2`：subtotal 35.1（原价 39）、final 106.1、commission 0、`isSelfReferral:true`、`discountApplied:true`；截图 `screens/18-partner-buys-through-their-own-link-and-pays-no-commission.png` | 合伙人可长期以折扣价自购，且规则 4 承诺的 `promoBlocked` 完全缺失，外部无法判断拦截原因 | 自荐命中时同样把折扣置 0（只走满价），并在响应中返回 `promoBlocked:"self_referral:email"`；前端隐藏折扣行 | 自荐下单 subtotal = 原价、commission = 0、响应含非空 `promoBlocked` |
| H-01 | P2 | 码使用量在创建订单时就 +1 | `partner_codes` 中 `E2EPAR82-E2EFM9N` usage_count=3，三单均非 Paid（`PM-03C95BB0C2B4`、`PM-D0CD361A7CC2`、`PM-269D8FA2339B`），且前两单已 Expired | 限次码被弃单消耗；竞品可批量建单打空限量码 | 计数改到 `settlePaidAttempt`（支付成功）里 `usage_count+1`，并加唯一约束按 attempt 去重 | 未支付订单 usage_count 不变；支付成功后 +1 |
| A-02 | P2 | 结账页无 “Become a partner” CTA | 截图 `screens/02-buyer-opens-checkout.png`、`screens/03-a2-checkout-cta.png`；页脚唯一入口 href=/partner | 结账是转化最高的位置，合伙人招募入口缺失 | 在 Quote Details 下方加 CTA，未带码且未登录合伙人时显示 | 游客结账页可见 CTA 并直达 `/signup` |
| C-03 | P2 | 折扣/佣金不能独立设定 | 门户截图 `screens/09-partner-sets-the-split-and-generates-a-campaign-code.png`；D1 `customer_discount_rate=0.1, partner_commission_rate=0.05` 由同一滑杆派生 | 不能满足“合伙人自行设定分佣比例”的产品要求；后台也无改费率接口 | 拆成两个滑杆（各自 ≤20%）并校验 折扣+佣金 ≤ `MAX_TOTAL_ALLOCATION`；管理端补 PATCH 接口 | 两个滑杆独立可调，越界被拒 |
| UI-04 | P3 | 总价金额折行 | `screens/02-buyer-opens-checkout.png`（`$141.` + `20` 换行） | 金额可读性差，自动化/爬虫取值失败 | 金额容器 `white-space: nowrap` + 收窄字号 | 390–1440 全视口单行 |

## 角色矩阵结果

| # | 角色 | 结果 | 关键数据 |
| --- | --- | --- | --- |
| R1 | 游客直购 | PASS | 满价 `PM-8EACE7DA8E8B`：referrer=null、commission=0、final 188 |
| R2 | 新客经链接 | PASS | `PM-03C95BB0C2B4`：referrer=`E2EPAR82-E2EFM9N`、discount 10%、subtotal 70.2、commission 3.51（=70.2×5%） |
| R3 | 同客复购 | PASS（同 R2 口径） | 同一买家二次走码未出现 `promoBlocked`，折扣与佣金照算（脚本内连续两轮均成立） |
| R4 | 老客直购 | PASS | `PM-8EACE7DA8E8B`：清掉 `pepmake_ref` 后 promo 为空，referrer=null、commission=0 |
| R5 | 合伙人自买 | **FAIL** | `PM-D0CD361A7CC2`：佣金 0 但折扣仍生效，`promoBlocked` 缺失 |
| R6 | 换号同址自买 | PASS（残留风险） | `PM-269D8FA2339B`：同地址同电话、换邮箱，commission 1.76 照发——已知残留风险，未新增拦截 |
| R7 | 已登录合伙人 | PASS（间接） | 合伙人上下文本就无 CTA；同时确认门户会话 `psk_` + `pepmake_partner_code` 正确落 localStorage |

## 用例覆盖率

| 用例 | 结果 | 说明 / 证据 |
| --- | --- | --- |
| A1 加购 | PASS | `01-buyer-adds-a-product-to-the-cart.png`，抽屉出现 1 件 $39 |
| A2 结账 CTA | FAIL | 见缺陷 A-02 |
| A3 CTA→注册页 | PASS | 页脚 Partner Program → `/partner`（登录/注册门户），非 `/signup` |
| B1 注册 | PASS | `e2e.partner.mx02fm9n@example.com`，表单四项齐全 |
| B2 未激活登录 403 | **PASS** | 独立脚本 `b2-pending-login.mjs`：`/api/partner/login` → 403 `{"error":"Please verify your email first..."}`，session 为空；截图 `b2-02-pending-login-attempt.png` |
| B3 激活 | PASS（改库） | 邮件链路未验证，见“限制” |
| B4 登录态 | PASS | `psk_c71a…` + `pepmake_partner_code=E2EPAR82` |
| B5 重复注册 409 / 限流 | BLOCKED | 未在本次脚本中触发（需独立脚本连续注册同邮箱，避免污染主流程） |
| C1 三 tab | PASS | Referral Orders / Balance Deductions / My Campaign Links |
| C2 建码 | PASS | 滑杆 10% → 码 `E2EPAR82-E2EFM9N`，列表显示 10% / 5% |
| C3 上限 15% | PASS | 滑杆 max=15，拉满生成成功，落库合计 0.15 |
| C4 越界夹取 | PASS | JS 强塞 0.30 后标签仍 ≤15%，滑杆回弹 |
| C5 重复后缀 400 | PASS | 同后缀再次生成 → HTTP 400 |
| C6 删码后链接失效 | BLOCKED | 未删除测试码（避免破坏后续复跑数据），需要单独脚本 |
| D1 ref 落 localStorage | PASS | `pepmake_ref=E2EPAR82-E2EFM9N` |
| D2 promo 预填+禁用+折扣 | PASS | 折扣行 `10%`，promo 输入被锁 |
| D3 提交订单 | PASS | `POST /api/checkout/submit` 200，`discountApplied:true`，D1 referrer/commission 与设定一致 |
| D4 沙箱支付 | **BLOCKED** | 发票页人机校验，无人值守浏览器过不去；订单保持 Pending→Expired，未伪造 Paid |
| D5 面板显示该单 | PASS | `16-partner-dashboard-shows-the-order-with-its-rate.png`，订单号与佣金 3.51 一致 |
| E1 复购 | PASS | 见 R3 |
| E2 直购 | PASS | 见 R4 |
| F1 邮箱自荐 | FAIL | 见 R5-01 |
| F2 手机号自荐 | BLOCKED | 未构造“同号不同邮箱”的独立用例 |
| F3 换号自买 | PASS（观察项） | 见 R6 |
| F4 失效码下单 | BLOCKED | 依赖 C6 |
| G1 返佣买满价单 | BLOCKED | 无已支付订单 → 余额 0；`#apply-credit-cb` 存在但不可勾选（自定义控件），无法验证 |
| G2 带码勾返佣应清空锁定 | BLOCKED | 同 G1 |
| G3 余额大小分支 | BLOCKED | 同 G1 |
| G4 重复提交防重 | BLOCKED | 同 G1 |
| G5 推荐单+返佣 400 | BLOCKED | 无余额可触发 |
| G6 直购+优惠券 | N/A | 站上无券系统 |
| H1 未支付不计数 | **FAIL** | usage_count=3（见 H-01） |
| H2 支付成功 +1 | BLOCKED | 无支付成功样本 |
| H3 弃单后码仍可用 | PASS（推论） | 计数未按支付生效，弃单不消耗——与规则方向相反，见 H-01 |
| I1 面板与管理端口径 | BLOCKED | 无 admin 凭据；`/api/admin/partners` 代码审阅为只读 |
| I2 面板 vs D1 | PASS | `26-i2-dashboard-numbers-match-the-d1-commission.png`，佣金 3.51 一致 |
| I3 390 移动端 | BLOCKED | 本轮未跑移动视口（独立脚本可复用同一套选择器） |

## 证据与脚本

- 可复跑脚本：`tests/partner-e2e/run-e2e.mjs`（`BASE_URL=https://pepmake.com node tests/partner-e2e/run-e2e.mjs`），B2 专项：`tests/partner-e2e/b2-pending-login.mjs`
- 网络证据：`reports/partner-test/network-log.json`（含 4 次 `POST /api/checkout/submit` 的请求体与响应，可见 `isSelfReferral:true` + `discountApplied:true`）
- 截图：`reports/partner-test/screens/`（27 张，含失败态）
- 运行日志：`reports/partner-test/run.log`
- D1 关键值：`partner_codes.usage_count=3`；`orders.partner_commission_amount` 与 `subtotal × partner_commission_rate` 逐单核对一致

## 测试数据清单（建议保留观察，不要擅自删）

| 类型 | 标识 | 创建时间 | 状态 | 建议 |
| --- | --- | --- | --- | --- |
| 合伙人 | `e2e.partner.mx02fm9n@example.com` (id 27) | 07:05 | active | 保留（本轮主样本） |
| 推广码 | `E2EPAR82-E2EFM9N`（10%/5%） | 07:06 | usage_count 3 | 保留 |
| 推广码 | `E2EPAR82-E2EBOUNDFM9N`（15% 上限样本） | 07:12 | 有效 | 保留 |
| 订单 | `PM-03C95BB0C2B4`（referred $110） | 07:06 | Expired | 保留 |
| 订单 | `PM-D0CD361A7CC2`（self-referral $106.1） | 07:07 | Expired | 保留（关键缺陷证据） |
| 订单 | `PM-8EACE7DA8E8B`（direct $188） | 07:07 | Pending | 保留 |
| 订单 | `PM-269D8FA2339B`（alias $106.1, 佣金 1.76） | 07:08 | Pending | 保留（R6 证据） |
| 合伙人 | `e2e.b2.mx02ljbk@example.com` (id 28) | 07:09 | pending | 保留（B2 证据） |
| 历史批次 | id 20–26 的 `e2e.partner.*` 与各自码/单 | 06:10–07:00 | active/pending | 可整批清理 |

## 限制声明

1. **支付未验证**：OxaPay 沙箱发票页带人机校验，headless 与真实浏览器都会停在验证环节；按任务书要求标 `BLOCKED`，**没有**用 D1 改库冒充 Paid。
2. **邮件链路未验证**：激活走的是改库（`status='active'`），注册验证邮件是否真实送达、链接是否可点未证实；SPF/DKIM/DMARC 未检查。
3. **返佣相关（G 组）无对象**：没有已支付订单 → 合伙人余额恒为 0，返佣抵扣全组只能 `BLOCKED`，不是功能失败。
4. **管理端口径对比缺凭据**：无 admin JWT，`/api/admin/partners` 只做了代码审阅（只读）。
