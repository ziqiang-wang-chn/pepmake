# 测试执行手册（命令、环境与工具）

> 本文件把「怎么跑」固定下来：环境怎么起、数据怎么造、API 怎么打、结果怎么记。

## 1. 环境准备

### 1.1 本地前端（仅 UI 类用例）
```bash
cd F:/deomo
npm install          # 首次
npm run dev          # Vite，输出 Local: http://localhost:5173/
```
- 只能验证纯前端行为（布局、文案、路由跳转、表单校验）。
- **不要**用它验证 `/api/*`：vite 没有 Functions 运行时，请求会落到 index.html。

### 1.2 本地全栈（推荐，含 Functions + 本地 D1）
```bash
npm run build
node scripts/local-db.mjs                       # 初始化本地 D1（如已初始化可跳过）
node node_modules/wrangler/bin/wrangler.js pages dev dist --port 8788 --persist-to .wrangler/state
```
- 访问 `http://127.0.0.1:8788`，此时 `/api/*` 可用。
- 本机坑：直接写 `npx wrangler` 会报 `'C:\Program' is not recognized…`，必须用 `node node_modules/wrangler/bin/wrangler.js`。

### 1.3 线上
- 站点：https://pepmake.com（Cloudflare Pages，`master` 分支）。
- 只读查询线上 D1：
```bash
node node_modules/wrangler/bin/wrangler.js d1 execute pepmake-db --remote \
  --command "SELECT country_code, carrier, is_active FROM shipping_rate_cards WHERE country_code='MX';"
```
- 写线上 D1 前必须先本地演练；`--file` 导入时 **不能** 带 `BEGIN/COMMIT`（wrangler 会拒绝执行事务语句）。

## 2. 测试数据准备

| 用途 | 数据 | 获取方式 |
| --- | --- | --- |
| 正常下单商品 | `retatrutide`（10mg） | `/products/retatrutide` |
| 无费率国家 | `XA`（测试用假代码） | 运费接口直接传 `country=XA` |
| 停用线路国家 | `MX`、`IL`（QC 专线 `is_active=0`） | 运费接口传 `country=MX` |
| 拆包验证 | `BR` 2.5kg / `MX` 3kg（BX 卡上限 2kg） | 运费接口传 `weight` |
| 推荐排序验证 | `US`（FDX priority=100）、`BR`/`MX`（BX priority=100） | 同上 |
| 分销码 | 后台新建或复用已有 partner_code | `/api/partner/*`、D1 `partner_codes` |
| 已支付订单 | 后台手工确认或 webhook 模拟 | `/api/admin/manual-confirm` |
| 待支付订单 | 正常结账后不付款 | `/checkout` 流程 |
| 批次号（COA） | 任一 `coa_records` 中的 `batch_no` | `SELECT batch_no FROM coa_records LIMIT 3;` |

## 3. 常用命令

```bash
# 静态校验（prebuild 自动跑）
npm run validate:products

# 单元测试（4 个文件 / 12 条）
node --test tests/

# 构建
npm run build

# 预渲染（单独跑，会访问线上）
npm run prerender

# 部署（build → pages deploy → 轮询新 bundle → 抓快照 → 校验探针）
npm run deploy
```

### 3.1 直接打 API 的模板
```bash
# 运费
curl -s "https://pepmake.com/api/shipping/rates?country=US&weight=0.5" | node -e "
let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{
  const j=JSON.parse(s);
  console.log('fee',j.shippingFee,'rec',j.recommendedId,'manual',j.manualQuote);
  (j.options||[]).forEach(o=>console.log(o.id,o.carrierName,o.shippingFee,o.available,o.packageCount));
})"
```
```bash
# 产品数量
curl -s https://pepmake.com/api/products | node -e "
let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log((Array.isArray(j)?j:j.products||[]).length)})"
```

### 3.1b 自动化冒烟脚本（推荐每次部署后跑）
```bash
node scripts/smoke-check.mjs https://pepmake.com
```
- 覆盖 01-smoke-p0.md 中可自动化的 8 条只读检查：路由 200、404、产品数量、运费 US/BR/MX/XA、关键页已渲染 HTML。
- 全通过退出码 0，任一失败退出码 1 并打印 FAIL 行与实测值。
- 只发 GET，不改数据，可直接对线上跑。

### 3.2 Playwright（端到端）
仓库里已有可复用的浏览器脚本（`scripts/prerender.cjs` 内含启动逻辑）。自建脚本时：
```js
// 必须写在 F:/deomo 目录下运行，否则找不到 playwright 依赖
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:8788/checkout', { waitUntil: 'networkidle' });
```
- 截图一律用**新文件名**（同名文件会命中 `read_image` 缓存，看到的是旧图）。
- 元素级截图用 `locator.screenshot()`，`page.screenshot({clip})` 在部分版本会抛错。

## 4. 结果记录规范

- 每条用例记录：`ID | ✅/❌/⏭ | 实测值 | 执行人 | 时间 | 环境(本地/线上) | 缺陷链接`。
- 金额类用例必须记录**实际数字**（不是“通过”），便于回归比对。
- 失败用例保留：请求/响应原文、截图、D1 查询结果。

## 5. 发布检查单（可复制到 PR 描述）

```
[ ] npm run validate:products 通过
[ ] node --test tests/ 12/12 通过
[ ] npm run build 通过，dist/prerender 非空
[ ] 01-smoke-p0.md 全部通过
[ ] 部署后探针 5/5 为已渲染 HTML
[ ] 线上 /api/shipping/rates 抽查 US/BR/MX/XA 符合预期
[ ] 线上关键页无 5xx、无控制台报错
```

## 6. 回滚预案

| 场景 | 动作 |
| --- | --- |
| 前端构建有严重问题 | Cloudflare Pages 控制台回滚到上一个 Deployment（或 `git revert` 后重部署） |
| 运费数据错误 | 重新执行上一版 `sql/logistics_rate_cards_*.sql` 覆盖 `shipping_rate_cards`（先 `DELETE FROM shipping_rate_cards;`） |
| 表结构变更出错 | 按 `sql/schema.sql` 中对应 `ensureColumn` 记录反向 ALTER；数据从 `order_items` 只读无影响 |
| 预渲染快照陈旧 | `npm run prerender` 单独重跑，不必整包部署 |
