#!/usr/bin/env node
/**
 * 自动化冒烟检查（对照 docs/testing/01-smoke-p0.md 的只读用例）
 * 用法: node scripts/smoke-check.mjs [baseUrl]
 * 全部只读，可在线上直接跑；失败退出码 1。
 */
const BASE = (process.argv[2] || 'https://pepmake.com').replace(/\/$/, '');
const results = [];
const ok = (id, name, detail) => results.push({ id, name, pass: true, detail });
const bad = (id, name, detail) => results.push({ id, name, pass: false, detail });

async function get(path, headers = {}) {
  const res = await fetch(BASE + path, { headers, redirect: 'follow' });
  const text = await res.text();
  return { status: res.status, text };
}

const visibleLen = (html) =>
  html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;

async function checkRoutes() {
  const routes = ['/', '/products', '/products/retatrutide', '/quality', '/about', '/blog', '/custom', '/contact', '/faq', '/shipping', '/terms', '/privacy'];
  const failures = [];
  for (const r of routes) {
    try { const res = await get(r); if (res.status !== 200) failures.push(r + ':' + res.status); }
    catch { failures.push(r + ':ERR'); }
  }
  failures.length ? bad('SMK-011', '关键路由全部 200', failures.join(', '))
    : ok('SMK-011', '关键路由全部 200', routes.length + ' 条');
}

async function check404() {
  const res = await get('/this-page-does-not-exist');
  const pass = res.status === 404 || /not found|page.*exist/i.test(res.text);
  pass ? ok('SMK-012', '未知路径 404', 'HTTP ' + res.status) : bad('SMK-012', '未知路径 404', 'HTTP ' + res.status);
}

async function checkProducts() {
  const res = await get('/api/products');
  let n = 0;
  try { const j = JSON.parse(res.text); n = (Array.isArray(j) ? j : j.products || []).length; } catch {}
  n === 100 ? ok('SMK-013', '产品接口 100 个', String(n)) : bad('SMK-013', '产品接口 100 个', 'n=' + n + ' http=' + res.status);
}

async function rates(query) {
  const res = await get('/api/shipping/rates?' + query);
  try { return JSON.parse(res.text); } catch { return null; }
}

async function checkShipping() {
  {
    const j = await rates('country=US&weight=0.5');
    const rec = j?.recommendedServiceId || '';
    rec.startsWith('FDX:US')
      ? ok('SMK-020', 'US 0.5kg 推荐 FedEx', rec + ' fee=' + j.shippingFee)
      : bad('SMK-020', 'US 0.5kg 推荐 FedEx', 'rec=' + rec);
  }
  {
    const j = await rates('country=BR&weight=2.5');
    const bx = (j?.options || []).find((o) => String(o.id).startsWith('BX:BR') && o.shippingFee !== null);
    const rec = j?.recommendedServiceId || '';
    const pass = bx && bx.packageCount === 2 && rec.startsWith('BX:BR');
    pass ? ok('SMK-021', 'BR 2.5kg 拆 2 包且推荐 BX', 'fee=' + j.shippingFee + ' pkg=' + bx.packageCount)
      : bad('SMK-021', 'BR 2.5kg 拆 2 包且推荐 BX', 'pkg=' + bx?.packageCount + ' rec=' + rec);
  }
  {
    const j = await rates('country=MX&weight=1');
    const qc = (j?.options || []).find((o) => String(o.id).startsWith('QC:MX'));
    const rec = j?.recommendedServiceId || '';
    const pass = qc && qc.shippingFee === null && qc.unavailableReason === 'temporarily_suspended' && rec.startsWith('BX:MX');
    pass ? ok('SMK-022', 'MX 推荐 BX 且 QC 标记停用', 'reason=' + qc.unavailableReason + ' rec=' + rec)
      : bad('SMK-022', 'MX 推荐 BX 且 QC 标记停用', 'fee=' + qc?.shippingFee + ' reason=' + qc?.unavailableReason + ' rec=' + rec);
  }
  {
    const j = await rates('country=XA&weight=1');
    const pass = j && j.manualQuote === true && (j.options || []).length === 0;
    pass ? ok('SMK-023', '无费率国家转人工报价', 'reason=' + j.manualQuoteReason)
      : bad('SMK-023', '无费率国家转人工报价', JSON.stringify(j && { manual: j.manualQuote, n: (j.options || []).length, reason: j.manualQuoteReason }));
  }
}

async function checkPrerender() {
  const probes = ['/', '/products/retatrutide', '/about', '/quote', '/blog'];
  const failures = [];
  for (const p of probes) {
    try {
      const res = await get(p);
      const hasH1 = /<h1[^>]*>[^<]{2,}/.test(res.text);
      const vis = visibleLen(res.text);
      if (res.status !== 200 || vis < 1500 || !hasH1) failures.push(p + '(vis=' + vis + ',h1=' + hasH1 + ')');
    } catch { failures.push(p + ':ERR'); }
  }
  failures.length ? bad('SMK-014', '关键页返回已渲染 HTML', failures.join(', '))
    : ok('SMK-014', '关键页返回已渲染 HTML', probes.length + ' 页');
}

async function main() {
  console.log('base:', BASE);
  await checkRoutes();
  await check404();
  await checkProducts();
  await checkShipping();
  await checkPrerender();

  const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);
  console.log('\n' + pad('ID', 10) + pad('结果', 6) + pad('名称', 30) + '详情');
  console.log('-'.repeat(100));
  for (const r of results) console.log(pad(r.id, 10) + pad(r.pass ? 'PASS' : 'FAIL', 6) + pad(r.name, 30) + r.detail);
  const failed = results.filter((r) => !r.pass);
  console.log('\n合计 ' + results.length + ' ｜ 通过 ' + (results.length - failed.length) + ' ｜ 失败 ' + failed.length);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error('smoke-check 异常:', e.message); process.exit(2); });