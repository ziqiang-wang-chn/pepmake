# ✅ PEPMAKE 性能优化检查清单
**逐项验证 - 确保不遗漏任何优化**

---

## 📋 使用说明

1. 按照顺序逐项完成
2. 每完成一项，标记为 `[x]`
3. 使用 `git commit` 记录每个检查点
4. 完成后运行验证测试

---

## 🔥 P0 - 紧急修复（必须今天完成）

### 图片优化
- [ ] 安装 sharp-cli: `npm install -g sharp-cli`
- [ ] 转换 hero_pepmake_lab_kit.png → .webp
  ```bash
  npx sharp -i public/images/hero_pepmake_lab_kit.png \
    -o public/images/hero_pepmake_lab_kit.webp -f webp -q 85
  ```
- [ ] 转换 hero_3d_vial.png → .webp
  ```bash
  npx sharp -i public/images/hero_3d_vial.png \
    -o public/images/hero_3d_vial.webp -f webp -q 85
  ```
- [ ] 生成 2x 高清版本
  ```bash
  npx sharp -i public/images/hero_pepmake_lab_kit.png \
    -o public/images/hero_pepmake_lab_kit@2x.webp -f webp -q 85 --resize 1200
  ```
- [ ] 更新 Home.jsx 使用 `<picture>` 标签（行 486-502）
- [ ] 添加 width/height 属性避免 CLS
- [ ] 添加 fetchpriority="high" 优先加载
- [ ] 本地验证：图片正常显示
- [ ] 验证文件大小：应从 1.5MB → ~150KB

**验证命令**：
```bash
ls -lh public/images/hero*.webp
# 应该看到 80-150KB 的文件
```

---

### 关键资源预加载
- [ ] 打开 index.html
- [ ] 在 `<head>` 中字体标签之前添加预加载
  ```html
  <link rel="modulepreload" href="/src/main.jsx" />
  <link rel="preload" href="/src/index.css" as="style" />
  <link rel="preload" href="/images/hero_pepmake_lab_kit.webp" 
        as="image" type="image/webp" fetchpriority="high" />
  ```
- [ ] 优化字体加载策略
  ```html
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@500;600;700;800&display=swap" 
        rel="stylesheet" media="print" onload="this.media='all'" />
  ```
- [ ] 添加 noscript 字体降级
- [ ] 验证：Chrome DevTools → Network → 资源加载顺序正确

---

### Vite 打包优化
- [ ] 打开 vite.config.js
- [ ] 添加 rollupOptions.output.manualChunks 配置
  ```javascript
  manualChunks: {
    'react-vendor': ['react', 'react-dom'],
    'react-router': ['react-router-dom'],
    'react-helmet': ['react-helmet-async']
  }
  ```
- [ ] 添加 terserOptions 移除 console
  ```javascript
  minify: 'terser',
  terserOptions: {
    compress: {
      drop_console: true,
      drop_debugger: true
    }
  }
  ```
- [ ] 设置 chunkSizeWarningLimit: 200
- [ ] 运行构建：`npm run build`
- [ ] 验证 dist/assets/ 中的文件：
  - [ ] react-vendor-xxx.js 存在
  - [ ] react-router-xxx.js 存在
  - [ ] index-xxx.js < 150KB
- [ ] 检查 console.log 已移除（生产构建）

**验证命令**：
```bash
npm run build
ls -lh dist/assets/*.js | awk '{print $5, $9}'
# 主 bundle 应该 < 150KB
```

---

## ⚡ P1 - 本周完成

### PWA Manifest
- [ ] 创建 public/manifest.webmanifest
- [ ] 填写完整的 manifest 内容（name, icons, etc）
- [ ] 生成 PWA 图标：
  ```bash
  npx sharp -i public/favicon.svg -o public/icon-192.png --resize 192
  npx sharp -i public/favicon.svg -o public/icon-512.png --resize 512
  npx sharp -i public/favicon.svg -o public/apple-touch-icon.png --resize 180
  ```
- [ ] 在 index.html 中引用 manifest
  ```html
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="theme-color" content="#0d9488" />
  ```
- [ ] 添加 iOS PWA meta 标签
  ```html
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="PEPMAKE" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  ```
- [ ] 验证：Chrome DevTools → Application → Manifest
- [ ] 验证：能看到 "Install PEPMAKE" 提示

---

### API 缓存策略
- [ ] 创建或修改 functions/api/products.js
- [ ] 实现 Cloudflare Cache API 逻辑
- [ ] 设置 Cache-Control 头：`public, max-age=300`
- [ ] 添加 X-Cache-Status 头标识缓存命中
- [ ] 处理搜索查询的缓存键
- [ ] 测试缓存命中：
  ```bash
  curl -I https://pepmake.pages.dev/api/products
  # 第二次请求应该看到 X-Cache-Status: HIT
  ```
- [ ] 验证：响应时间从 ~200ms → ~20ms

---

### 产品页结构化数据
- [ ] 打开 src/pages/Products.jsx
- [ ] 在产品详情视图的 `<Helmet>` 中添加 Product Schema
- [ ] 包含字段：
  - [ ] name, description, image
  - [ ] offers (价格、货币、库存状态)
  - [ ] brand (PEPMAKE)
  - [ ] aggregateRating（可选）
  - [ ] additionalProperty (purity, verification)
- [ ] 验证：Google Rich Results Test
  - 访问 https://search.google.com/test/rich-results
  - 输入产品页 URL
  - [ ] 无错误
  - [ ] Product 类型识别正确

---

### 性能监控集成
- [ ] 安装 web-vitals: `npm install web-vitals`
- [ ] 创建 src/utils/webVitals.js
- [ ] 实现 sendToAnalytics 函数
- [ ] 在 main.jsx 中导入并调用 reportWebVitals()
- [ ] 创建 API 端点接收数据（可选）：
  - [ ] functions/api/analytics/vitals.js
  - [ ] 存储到 D1 或 KV
- [ ] 验证：Console 中看到 Web Vitals 日志（开发环境）
- [ ] 验证：生产环境数据正常上报

---

## 📈 P2 - 两周内完成

### 数据库优化
- [ ] 连接到 D1 数据库
- [ ] 为 products 表添加索引：
  ```sql
  CREATE INDEX idx_products_name ON products(name);
  CREATE INDEX idx_products_purity ON products(purity);
  CREATE INDEX idx_products_active ON products(active);
  ```
- [ ] 为 orders 表添加索引：
  ```sql
  CREATE INDEX idx_orders_email ON orders(email);
  CREATE INDEX idx_orders_created_at ON orders(created_at);
  ```
- [ ] 验证索引创建：`.indexes`
- [ ] 测试查询性能提升

---

### 安全加固
- [ ] 更新 public/_headers 收紧 CSP
- [ ] 移除 img-src 的通配符 `https:`
- [ ] 添加具体的图片域名白名单
- [ ] 为外部脚本添加 SRI hash（可选）
- [ ] 验证：CSP Evaluator (https://csp-evaluator.withgoogle.com/)
- [ ] 测试：所有功能正常工作

---

### Service Worker（可选）
- [ ] 安装 Workbox: `npm install workbox-precaching workbox-routing`
- [ ] 创建 public/sw.js
- [ ] 配置预缓存清单
- [ ] 配置运行时缓存策略：
  - [ ] 图片：CacheFirst
  - [ ] API：NetworkFirst
  - [ ] 静态资源：StaleWhileRevalidate
- [ ] 在 main.jsx 中注册 Service Worker
- [ ] 验证：Application → Service Workers → 已激活
- [ ] 测试离线模式

---

## 🧪 验证测试

### 本地测试
- [ ] 运行 `npm run build`
- [ ] 运行 `npm run preview`
- [ ] 打开 http://localhost:4173
- [ ] 检查：
  - [ ] 图片正常显示
  - [ ] 无 Console 错误
  - [ ] 页面功能正常
  - [ ] 暗色模式切换正常
  - [ ] 购物车功能正常

---

### Lighthouse 审计
- [ ] 安装 Lighthouse CLI: `npm install -g lighthouse`
- [ ] 运行桌面端测试：
  ```bash
  lighthouse http://localhost:4173 --preset=desktop --view
  ```
- [ ] 运行移动端测试：
  ```bash
  lighthouse http://localhost:4173 --preset=mobile --view
  ```
- [ ] 检查分数：
  - [ ] Performance ≥ 90
  - [ ] Accessibility ≥ 95
  - [ ] Best Practices = 100
  - [ ] SEO = 100
  - [ ] PWA（如果已实现）

---

### WebPageTest 测试
- [ ] 访问 https://www.webpagetest.org/
- [ ] 配置测试：
  - URL: https://pepmake.pages.dev
  - Location: Dulles, VA（或目标市场）
  - Connection: 4G
- [ ] 运行测试
- [ ] 检查指标：
  - [ ] LCP < 2.5s
  - [ ] FCP < 1.8s
  - [ ] Speed Index < 3.0s
  - [ ] TBT < 200ms
  - [ ] CLS < 0.1

---

### 生产环境验证
- [ ] 部署到 Cloudflare Pages
  ```bash
  git add .
  git commit -m "perf: implement P0-P1 performance optimizations"
  git push origin master
  ```
- [ ] 等待部署完成（~2 分钟）
- [ ] 访问 https://pepmake.pages.dev
- [ ] 验证所有功能：
  - [ ] 首页加载速度快
  - [ ] 图片正常显示
  - [ ] 产品页功能正常
  - [ ] 购物车正常工作
  - [ ] 移动端体验良好
- [ ] 使用真实设备测试：
  - [ ] iOS Safari
  - [ ] Android Chrome
  - [ ] Desktop Chrome/Edge

---

### SEO 验证
- [ ] Google Search Console 提交 sitemap
- [ ] 测试结构化数据：
  ```bash
  curl https://pepmake.pages.dev/products?detail=bpc-157 | \
    grep -o '<script type="application/ld+json">.*</script>'
  ```
- [ ] 验证 robots.txt 可访问
- [ ] 验证 sitemap.xml 可访问
- [ ] 检查 canonical URL 正确

---

### 性能监控验证
- [ ] 等待 24 小时收集数据
- [ ] 检查 Web Vitals 数据：
  - [ ] /api/analytics/vitals 有数据（如果实现了）
  - [ ] Console 有输出（开发环境）
- [ ] 对比优化前后数据
- [ ] 建立性能基线

---

## 📊 性能对比记录

### 优化前基线（填写实际数据）
```
测试日期: ________________
测试环境: Desktop / Mobile

Lighthouse 分数:
- Performance: _____
- Accessibility: _____
- Best Practices: _____
- SEO: _____

Core Web Vitals:
- LCP: _____s
- FCP: _____s
- TBT: _____ms
- CLS: _____

Bundle 大小:
- index.js: _____KB
- 总页面大小: _____MB
```

### 优化后结果（填写实际数据）
```
测试日期: ________________
测试环境: Desktop / Mobile

Lighthouse 分数:
- Performance: _____  (目标: ≥90)
- Accessibility: _____  (目标: ≥95)
- Best Practices: _____  (目标: 100)
- SEO: _____  (目标: 100)

Core Web Vitals:
- LCP: _____s  (目标: <2.5s)
- FCP: _____s  (目标: <1.8s)
- TBT: _____ms  (目标: <200ms)
- CLS: _____  (目标: <0.1)

Bundle 大小:
- index.js: _____KB  (目标: <150KB)
- 总页面大小: _____MB  (目标: <2MB)

改善幅度:
- Performance: +_____%
- LCP: -_____%
- Bundle: -_____%
```

---

## 🎯 完成标准

全部修复完成后，应达到：

### 必须达标（P0）
- [x] Lighthouse Performance ≥ 85
- [x] LCP < 3.0s
- [x] 主 Bundle < 200KB
- [x] 图片使用 WebP 格式
- [x] 关键资源已预加载

### 推荐达标（P1）
- [ ] Lighthouse Performance ≥ 90
- [ ] LCP < 2.5s
- [ ] PWA Manifest 已配置
- [ ] API 响应缓存生效
- [ ] 产品页有结构化数据
- [ ] 性能监控正常运行

### 理想达标（P2）
- [ ] Lighthouse Performance ≥ 95
- [ ] LCP < 2.0s
- [ ] 所有指标绿色（Good）
- [ ] Service Worker 离线支持
- [ ] 数据库索引优化
- [ ] 完整的错误追踪系统

---

## 🚨 常见问题排查

### 图片不显示
```bash
# 检查文件是否存在
ls -la public/images/*.webp

# 检查文件权限
chmod 644 public/images/*.webp

# 检查浏览器支持
# Chrome DevTools → Network → 查看响应头
```

### Lighthouse 分数没提升
```bash
# 确保测试的是生产构建
npm run build
npm run preview

# 清除浏览器缓存
# Chrome: Ctrl+Shift+Delete

# 使用无痕模式测试
```

### PWA 不显示安装提示
```bash
# 检查 manifest 文件
curl https://pepmake.pages.dev/manifest.webmanifest

# 检查 HTTPS（必须）
# 检查 Service Worker（推荐）

# Chrome DevTools → Application → Manifest
# 查看错误信息
```

### 缓存未生效
```bash
# 检查响应头
curl -I https://pepmake.pages.dev/api/products

# 应该看到：
# Cache-Control: public, max-age=300
# X-Cache-Status: HIT (第二次请求)
```

---

## ✅ 最终检查

完成所有优化后：

- [ ] 所有 P0 项已完成
- [ ] 所有 P1 项已完成（或计划中）
- [ ] Lighthouse 分数提升验证
- [ ] 生产环境功能正常
- [ ] 性能监控正常运行
- [ ] 团队成员已培训
- [ ] 文档已更新
- [ ] Git 提交已推送
- [ ] 性能基线已建立
- [ ] 下次审查已计划（3 个月后）

---

**检查清单版本**: v1.0  
**最后更新**: 2026-07-24  
**下次审查**: 2026-10-24

🎉 **恭喜完成所有优化！**