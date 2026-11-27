# PEPMAKE 站点修复记录（第二轮）

日期：2026-11-27
仓库：`F:\deomo`
基线：`5cb0bb4`

## 一、后台：取消批量，只保留单篇

- 删除文章编辑器侧栏的「下载批量上传模板 / 批量上传并发布 / 确认整批发布」入口、批量预检状态与 `importBatch()`。
- `src/data/articleImport.js` 只保留版本打包下载，移除 ZIP/CSV 批量解析与模板。
- `/api/pepadm` 删除 `validate-batch` 与 `publish-batch`，只接受 `action: 'publish'` 的单篇请求。
- `scripts/test-article-publication.mjs` 改为单篇发布用例，`node --test` 3/3 通过。

## 二、后台发布队列

- 一次 Worker tick 由 3 项提高到 5 项（单篇文章的 4 个译文可同一轮跑完），翻译并发限 3。
- 取消任务在 Worker 运行中生效：翻译前、写库前、每轮结束都检查 `cancelled`，不再等批次边界。
- 归档任务进度弹框显示 `attempts`（尝试次数），旧纯文本错误标注「旧记录，可直接重试」。
- 新增英文兜底：仅当 `PROVIDER_CONFIG`（翻译密钥未配置）时，把英文原稿写入该语种并标记 `fallback_locale: 'en'`；弹框显示「英文兜底」。可用 `ARTICLE_ALLOW_ENGLISH_FALLBACK=false` 关闭。

## 三、前台英文硬编码

- Checkout 支付结果页、待付款页、订单摘要、国家选择、优惠码、地址表单、购物车合并弹框等全部接入 `checkout.*` 词条（五语各 110 条，集中在 `src/i18n/checkoutExtra.js`）。
- 商品详情页：RUO 提示、批文档、QA 邮件入口、无图提示、PDF 报告标签、单位 `/ vial`、图片 alt/aria 接入五语。
- 非英文商品详情：`description` 优先使用 API 已本地化的 `desc`；英文技术档案（`ProductResearchDetails`）在非英文页面隐藏，避免整段英文正文。
- Cookie 同意条：`Necessary only`、保存偏好、三类 Cookie 说明接入五语（`miscExtra.js`）。
- 博客「Related Products / In Stock / Related Research」与 FAQ eyebrow 接入五语。

## 四、构建与预渲染

- `npm run build` 只做 `vite build`，不再默认抓线上站；新增 `npm run prerender`。
- 预渲染单个路由失败不再中止整轮，仅在 0 张快照时失败；部署脚本仍会拒绝空快照。
- 提交 `functions/_utils/prerender-routes.js` 漂移。
- `.gitignore` 增加 `outputs/` 与 `.tmp/`。

## 五、复核结论（已确认无问题）

- GTM / Google Ads 已只在 marketing 同意后由 `src/lib/analytics.js` 注入，`index.html` 无第三方脚本。
- 法语标点（NBSP）与西语 `¿…?` 配对扫描未再发现漏项。

## 六、仍未解决（需要业务输入）

1. **德语 Impressum**：仓库没有公司法定名称、注册地址、代表人与注册号，不能凭空编造。补齐这四项后可建 `/de/impressum` 并接入页脚。
2. **USD-only**：全站报价与结算固定 USD，没有汇率与本地币种配置；做多币种需要定价/汇率源。
3. **合作方门户**：`PartnerSignup`、`Affiliate` 仍为英文界面。若需要五语，需单独一轮约 60–80 条词条。
4. **商品技术档案**：40 个 SKU 的深度研究文案仍只有英文；非英文页已改为不展示英文档案，未做机器翻译（本地无 `DEEPSEEK_API_KEY`）。
