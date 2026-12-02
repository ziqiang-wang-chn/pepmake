import fs from 'node:fs';
import path from 'node:path';

const dir = 'docs/testing';
const chapters = [
  ['00-overview.md', '总览与策略'],
  ['01-smoke-p0.md', 'P0 冒烟用例'],
  ['02-storefront.md', '前台店面'],
  ['03-commerce.md', '交易链路'],
  ['04-platform.md', '平台与数据'],
  ['05-execution.md', '执行手册'],
];

const MODULE = {
  SMK: '冒烟', HOME: '首页', CAT: '产品列表/分类', PDP: '产品详情', COA: 'COA/质量',
  BLOG: '博客/内容', ABT: '关于页', SITE: '静态页/政策', UI: '导航与全局UI',
  SEO: 'SEO/结构化数据', CART: '购物车', CHK: '结账/询价', PAY: '支付',
  ORD: '订单', PRT: '分销/合作伙伴', ADM: '后台管理', DB: '数据层', RATE: '运费引擎',
  FX: '汇率', CNT: '内容管道', PRE: '预渲染', OPS: '运维部署', SEC: '安全合规',
  ROUTE: '路由', NAV: '导航与页脚', AGE: '年龄门', COOKIE: 'Cookie/同意', HOT: '首页热门板块',
  PLP: '分类列表', INFO: '站点信息页', FAQ: 'FAQ', PROMO: '优惠码/推荐码/积分', PROOF: '支付凭证',
  PTN: '分销账户', DASH: '分销看板', CLICK: '点击追踪', TEST: '规则单测', SHIP: '运费报价', API: '接口集成',
  FORM: '表单与联系页', PARTNER: '合作项目页', NF: '404 与错误页', RWD: '响应式',
  COAP: 'COA 管道', SEOP: 'SEO 预渲染',
};

const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const exists = (f) => fs.existsSync(path.join(dir, f));

const cases = [];
for (const [file] of chapters) {
  if (!exists(file)) continue;
  const lines = read(file).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^###\s+([A-Z]+)-(\d+)\s+(.*)$/.exec(lines[i]);
    if (!m) continue;
    const id = m[1] + '-' + m[2];
    const title = m[3].trim();
    let priority = '', type = '';
    for (let j = i + 1; j < Math.min(i + 14, lines.length); j++) {
      if (/^###\s/.test(lines[j])) break;
      const p = /优先级[:：]\s*(P[0-2])/.exec(lines[j]);
      if (p && !priority) priority = p[1];
      const t = /类型[:：]\s*([^｜|]+)/.exec(lines[j]);
      if (t && !type) type = t[1].trim();
    }
    cases.push({ id, module: MODULE[m[1]] || m[1], priority, type, title, file });
  }
}

const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const header = ['case_id', 'module', 'priority', 'type', 'title', 'source_file'];
const rows = cases.map((c) => [c.id, c.module, c.priority, c.type, c.title, c.file].map(esc).join(','));
const csv = '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n') + '\r\n';
fs.writeFileSync(path.join(dir, 'cases.csv'), csv, 'utf8');

const stat = cases.reduce((a, c) => { a[c.priority] = (a[c.priority] || 0) + 1; return a; }, {});
const byModule = cases.reduce((a, c) => { a[c.module] = (a[c.module] || 0) + 1; return a; }, {});
const present = chapters.filter(([f]) => exists(f));
const toc = present.map(([f, name], i) => '  ' + (i + 1) + '. ' + name + '（' + f + '）').join('\n');

const head = [
  '<!-- 本文件由 scripts/build-testing-manual.mjs 生成，请勿手工编辑 -->',
  '# PEPMAKE 全站测试用例手册',
  '',
  '> 站点 https://pepmake.com ｜ 代码库 F:/deomo ｜ 生成时间 ' + new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }),
  '> 用例总数 **' + cases.length + '** ｜ P0 ' + (stat.P0 || 0) + ' ｜ P1 ' + (stat.P1 || 0) + ' ｜ P2 ' + (stat.P2 || 0),
  '',
  '## 章节目录',
  '',
  '```',
  toc,
  '```',
  '',
  '## 模块分布',
  '',
  '| 模块 | 用例数 |',
  '| --- | --- |',
  ...Object.entries(byModule).sort((a, b) => b[1] - a[1]).map(([k, v]) => '| ' + k + ' | ' + v + ' |'),
  '',
  '---',
  '',
].join('\n');

const body = present.map(([f]) => '\n<!-- ===== ' + f + ' ===== -->\n\n' + read(f).replace(/^#\s+.*\r?\n/, '')).join('\n');
fs.writeFileSync(path.join(dir, 'TESTING-MANUAL.md'), head + body, 'utf8');

console.log(JSON.stringify({
  cases: cases.length,
  p0: stat.P0 || 0, p1: stat.P1 || 0, p2: stat.P2 || 0,
  missingPriority: cases.filter((c) => !c.priority).length,
  modules: byModule,
}, null, 2));