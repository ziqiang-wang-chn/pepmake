# 测试手册入口（docs/testing）

| 文件 | 说明 |
| --- | --- |
| [TESTING-MANUAL.md](TESTING-MANUAL.md) | **合订本**：473 条用例 + 总览 + 执行手册（脚本自动生成） |
| [cases.csv](cases.csv) | 结构化清单：case_id / module / priority / type / title / source |
| [00-overview.md](00-overview.md) | 功能全景、23 条路由、关键业务规则、分层策略、发布门槛、回归矩阵 |
| [01-smoke-p0.md](01-smoke-p0.md) | 31 条全站 P0 冒烟（每次发布必跑） |
| [02-storefront.md](02-storefront.md) | 前台店面 125 条 |
| [03-commerce.md](03-commerce.md) | 交易链路 178 条 |
| [04-platform.md](04-platform.md) | 数据/运费/预渲染/运维/安全 139 条 |
| [05-execution.md](05-execution.md) | 环境、测试数据、命令、记录规范、发布检查单、回滚预案 |

## 快速开始

```bash
# 自动可跑的部分（只读，可对线上执行）
node scripts/smoke-check.mjs https://pepmake.com   # 8 条自动冒烟，全 PASS 退出码 0
node --test tests/*.test.mjs                      # 单元测试
npm run validate:products                         # 目录数据校验
```

手工用例按 `01 → 02 → 03 → 04` 顺序执行；每章开头有统计表，每条用例格式固定：
`### ID 标题` + 优先级 / 类型 / 涉及代码 / 前置条件 / 步骤 / 预期结果 / 自动化建议。

## 修改方式

1. 只改 `00–05` 章节文件，不要手改 `TESTING-MANUAL.md` 与 `cases.csv`。
2. 改完执行：
   ```bash
   node scripts/build-testing-manual.mjs
   ```
   脚本会重新解析全部用例、校验优先级字段并重建合订本与 CSV。
3. 用例 ID 前缀按模块分配（见 `00-overview.md` 第 2 节）；新增模块需在脚本的 `MODULE` 映射里补中文名。
