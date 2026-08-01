/**
 * 统一主域名 pepmake.pages.dev → pepmake.com
 * 只处理生产生效的文件，跳过: .md 报告, lighthouse*.json, dist/, src/pages/Blog_working.jsx
 */
const fs = require('fs');
const path = require('path');

const ROOT = 'F:/deomo';

// 允许修改的文件清单（相对 ROOT）
const FILES = [
  'index.html',
  'src/App.jsx',
  'src/pages/Affiliate.jsx',
  'src/pages/Terms.jsx',
  'src/pages/About.jsx',
  'src/pages/Quality.jsx',
  'src/pages/Checkout.jsx',
  'src/pages/Contact.jsx',
  'src/pages/Products.jsx',
  'src/pages/Custom.jsx',
  'src/pages/Home.jsx',
  'src/pages/Blog.jsx',
  'src/pages/Privacy.jsx',
  'src/pages/Faq.jsx',
  'src/pages/PartnerSignup.jsx',
  'functions/_utils/response.js',
  'functions/_middleware.js',
  'functions/_utils/email.js',
  'functions/api/cron/recover-abandoned.js',
  'public/sitemap.xml',
  'public/robots.txt',
  'public/llms.txt',
];

const FROM = 'pepmake.pages.dev';
const TO = 'pepmake.com';

let total = 0;
for (const rel of FILES) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { console.log(`SKIP (missing): ${rel}`); continue; }
  const content = fs.readFileSync(abs, 'utf8');
  if (!content.includes(FROM)) { console.log(`NO-CHANGE: ${rel}`); continue; }
  const updated = content.split(FROM).join(TO);
  fs.writeFileSync(abs, updated, 'utf8');
  const count = content.split(FROM).length - 1;
  total += count;
  console.log(`UPDATED ${count}x: ${rel}`);
}
console.log(`\nTOTAL replacements: ${total}`);
