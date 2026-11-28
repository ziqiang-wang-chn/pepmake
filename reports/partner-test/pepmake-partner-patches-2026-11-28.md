# Partner 反套利补丁与返佣抵扣验证（2026-11-28）

站点：https://pepmake.com　仓库：`F:\deomo`　范围：客户侧结账与合伙人门户，不含 admin。

## 1. 结论

- 原先 `useCredit` 必然 401 的原因已定位并修复：前端送的是 `psk_…` 会话令牌，后端却按 JWT 校验（`verifyToken` 对非三段 token 直接返回 null）。现在统一走 `partner_sessions` 表校验。
- 两条硬规则已在服务端强制执行，前端同步做互斥提示：
  1. 返佣（store credit）只能支付**满价订单**：带推广码 / 推广链接 / 任何折扣时，服务端直接 400 拒绝，前端勾选返佣会自动清空推广码并锁定输入框。
  2. **收益跟着链接走**：只有经过推广链接（带 ref 码）的订单才有折扣与佣金，老客户直接进站是满价；只有合伙人**自买**才折扣与佣金同时置 0 并写入 `self_referral_blocked`，面板显示 "No payout"。复购客再次点链接照常享受。
- 顺带修掉三个同源问题：主码让利超过 15% 上限、限次码在「建单即计数」被弃单刷光、合伙人面板看不到费率。

验证：`node tests/partner-rules.test.mjs` 12/12 通过；`node tests/partner-wiring.test.mjs` 9/9 通过；`npx oxlint` 0 error（94 warnings 均为既有项）。

## 2. 补丁清单

| 文件 | 问题 | 补丁 |
|---|---|---|
| `functions/_utils/partner-session.js`（新增） | 会话令牌被当 JWT 校验 | `authenticatePartnerSession()`：Bearer 必须 `psk_` 前缀 + `partner_sessions` 未过期 + `partners.status='active'` |
| `functions/_utils/partner-rules.js`（新增） | 规则散落在结账里，无法单测 | `selfReferralReason`（email/phone）、`decideReferralRates`（自荐→折扣与佣金双 0）、`creditGuard`（credits 必须满价） |
| `functions/_utils/checkout-service.js` | 佣金 = 折扣（主码 20% > 15% 上限）；自荐只清佣金；建单即消耗限次码 | 主码佣金改用 `DEFAULT_COMMISSION_RATE`；`getPromotion` 接收 customer 并查同身份已付订单；`creditGuard` 在 `applyPartnerCredit` 之前；订单写入 `discount_amount`/`partner_discount_rate`/`partner_commission_rate`/`self_referral_blocked`/`customer_ip`；响应增加 `promoBlocked`；删除建单时的 `usage_count+1` |
| `functions/_utils/payment-settlement.js` | 同上 | 支付成功（含 `StoreCredit` 全抵扣分支）时才 `usage_count+1` |
| `functions/api/checkout/validate-code.js` | 主码佣金 fallback 0.10 与线上不一致 | fallback 改 0.05，与 `DEFAULT_COMMISSION_RATE` 一致 |
| `functions/api/partner/dashboard.js` | 面板只有金额，无法核对比例 | 返回每单 `discount`/`discountRate`/`commissionRate`/`commissionBlocked`；旧库缺列时回退到旧投影 |
| `src/pages/Checkout.jsx` | 可同时勾返佣 + 用推广码 | 勾选返佣即清空 `pepmake_ref` 与推广码并锁定输入；新增 "full price only" 说明 |
| `src/pages/Affiliate.jsx` | Commission 列只有金额 | 金额下方显示 `X% commission · Y% customer discount`；被拦截订单显示 "No payout: own or repeat purchase" |
| `src/i18n/checkoutExtra.js` | — | 新增 `checkout.creditFullPriceOnly`、`checkout.creditRemovedCode` |
| `sql/migrate-partner-antiabuse.sql`（新增） | 订单缺费率快照/拦截标记/IP | `ALTER TABLE orders` 加 5 列 + 2 个索引 |
| `tests/partner-rules.test.mjs`（新增） | — | 12 条纯规则断言 |
| `tests/partner-wiring.test.mjs`（新增） | — | 9 条「规则确实被接进请求路径」的回归断言 |
| `tests/partner-e2e/run-e2e.mjs`（新增） | — | Playwright 双 context 客户侧全流程 + 截图 + Markdown 报告 |

## 3. 规则矩阵（服务端判定）

| 场景 | 客户折扣 | 合伙人佣金 | 备注 |
|---|---|---|---|
| 新买家经推广链接首单 | 码上设定值 | 码上设定值 | 上限 20%，主码用站点配置 |
| 合伙人自己下单（邮箱或手机号相同） | 0 | 0 | `blockedReason='self_referral:email'` |
| 老客户直接进站下单（没有 ref 链接） | 0 | 0 | 收益跟着链接走，不跟人走；复购客再点链接仍按码上费率 |
| 买家勾选 store credit | 0 | 不适用 | 有码或有折扣 → 400 "…full-price order…" |
| 限次码 | — | — | 仅在订单支付成功后计数 |

## 4. 验证记录

- `node tests/partner-rules.test.mjs` → 12 pass（含自荐、复购、credit 互斥、费率上限）。
- `node tests/partner-wiring.test.mjs` → 9 pass（guard 必须先于 apply、结算处计数、订单写快照列、UI 清 ref、面板标记）。
- `npx oxlint` → 0 error。
- E2E 实跑：本机沙箱禁止子进程，Playwright 启动即 `browserType.launch: spawn EPERM`（与此前 Chrome headless `FATAL mojo` 同因），**未能在本环境生成截图**。脚本已通过 `node --check`，在能起浏览器的机器上按下节执行即可产出截图与报告。

## 5. 上线步骤（顺序不能换）

1. 迁移（测试库先跑）：
   ```
   npx wrangler d1 execute <DB> --remote --file=sql/migrate-partner-antiabuse.sql
   ```
   重复执行会在第一条 ALTER 报「duplicate column」，属预期，说明已迁移。
2. 构建与部署：`npm run deploy`（脚本内置快照携带与空壳探测，构建失败不会再推空站）。
3. 冒烟：/checkout 勾返佣后推广码应被清空；带码结账返回 `promoBlocked`；合伙人面板订单行出现费率。

## 6. E2E 执行（产出报告与截图）

```
BASE_URL=https://pepmake.com HEADED=1 npm run test:e2e:partner
```

- 无 `PARTNER_EMAIL` 时会自动注册一个新合伙人（从 Mailpit 取激活链接，或用 `VERIFY_TOKEN` 手动给）。
- 支付环节必须给 `D1_CMD`（测试库置 Paid），否则该步记为 BLOCKED，脚本不会伪造支付成功。
- 产物：`reports/partner-test/screens/*.png` 与 `reports/partner-test/partner-e2e-report.md`。
- 六段覆盖：加购→结账看到 "Become a partner" → 注册/激活/登录 → 自己设定分佣比例建码 → 新买家走链接拿折扣下单 → 面板看到费率与佣金；外加自荐拦截与返佣抵扣两段。

## 7. 未覆盖 / 需人工确认

- 真实支付回调未跑：D1_CMD 只验证结算后的展示与计数，不验证 OxaPay 签名与回调幂等。
- 邮件送达未验证：激活链接仅证明入队与链接可用，SPF/DKIM/DMARC 未断言。
- 残留套利面（已知、未修）：只按邮箱/手机识别自荐，合伙人用第二个邮箱 + 同一收货地址仍可通过自己链接拿折扣与佣金。若要把这条路堵死，需要按地址/IP 归并身份，误伤率会上升，建议先观察真实数据再定。
- 免登录的 `/partner/wholesale` 文档门户仍无鉴权，且无条件加载 Google Ads 标签，属上一轮遗留项。
