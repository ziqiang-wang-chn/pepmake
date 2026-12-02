#!/usr/bin/env node
/**
 * 从 docs/testing/cases.csv 导出「可投喂给自动化测试 AI」的批次清单。
 *
 * 用法:
 *   node scripts/export-test-batch.mjs --prefix HOME,PLP --priority P0
 *   node scripts/export-test-batch.mjs --chapter 02-storefront.md --priority P0 --full
 *   node scripts/export-test-batch.mjs --ids SMK-020,SMK-021 --full
 *
 * 参数:
 *   --prefix   模块前缀，逗号分隔（HOME,PLP,PDP...）
 *   --chapter  来源章节文件名（01-smoke-p0.md 等）
 *   --priority 优先级过滤（P0/P1/P2，逗号分隔）
 *   --ids      精确 ID 列表，逗号分隔
 *   --full     从章节文件抽出完整用例正文（推荐给 AI 时开启）
 *   --out      写入文件而不是打印
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, def = '') => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};
const flag = (name) => args.includes('--' + name);

const prefix = opt('prefix').split(',').filter(Boolean);
const chapter = opt('chapter');
const ids = opt('ids').split(',').filter(Boolean);
const priority = opt('priority').split(',').filter(Boolean);
const full = flag('full');
const outFile = opt('out');

const dir = 'docs/testing';
const parseCsv = (text) => {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 1; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows.filter((r) => r.length > 1);
};

const rows = parseCsv(fs.readFileSync(path.join(dir, 'cases.csv'), 'utf8'));
const picked = rows.filter(([id, , pri, , , src]) => {
  if (ids.length && !ids.includes(id)) return false;
  if (priority.length && !priority.includes(pri)) return false;
  if (chapter && src !== chapter) return false;
  if (prefix.length && !prefix.some((p) => id.startsWith(p + '-'))) return false;
  return true;
});

// 抽出章节里的完整用例正文
const bodies = new Map();
if (full) {
  const files = [...new Set(picked.map((r) => r[5]))];
  for (const f of files) {
    if (!fs.existsSync(path.join(dir, f))) continue;
    const blocks = fs.readFileSync(path.join(dir, f), 'utf8').split(/^###\s+/m).slice(1);
    for (const b of blocks) {
      const m = /^([A-Z]+-\d+)\s+(.*)/.exec(b);
      if (m) bodies.set(m[1], '### ' + m[0].trim() + '\n' + b.split('\n').slice(1).join('\n').replace(/\n###[\s\S]*$/, '').trim());
    }
  }
}

const out = [];
out.push('# 测试批次：' + (picked.length) + ' 条');
out.push('');
out.push('环境：____________________（本地全栈 / 线上只读）');
out.push('执行人：________  日期：________');
out.push('');
out.push('| ID | 优先级 | 类型 | 标题 |');
out.push('| --- | --- | --- | --- |');
for (const [id, , pri, type, title] of picked) out.push('| ' + id + ' | ' + pri + ' | ' + type + ' | ' + title + ' |');
out.push('');
if (full) {
  out.push('---', '');
  for (const r of picked) {
    const body = bodies.get(r[0]);
    if (body) out.push(body, '');
  }
}
const text = out.join('\n');
if (outFile) { fs.writeFileSync(outFile, text, 'utf8'); console.log('written', outFile, picked.length, 'cases'); }
else console.log(text);