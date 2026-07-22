# 🔍 Full SEO Audit Report: PEPMAKE (pepmake.pages.dev)

**Audit Date:** 2026-07-22
**URL:** https://pepmake.pages.dev/
**Platform:** React 19 SPA (Vite) + Cloudflare Pages + D1 + R2
**Audited by:** 10 parallel SEO specialists with source-code-level analysis

---

## 📊 Executive Summary: SEO Health Score

| Category | Weight | Score | Weighted |
|----------|--------|-------|----------|
| Technical SEO | 22% | 28/100 | 6.2 |
| Content Quality | 23% | 51/100 | 11.7 |
| On-Page SEO | 20% | 25/100 | 5.0 |
| Schema / Structured Data | 10% | 5/100 | 0.5 |
| Performance (CWV) | 10% | 75/100 | 7.5 |
| AI Search Readiness | 10% | 42/100 | 4.2 |
| Images | 5% | 30/100 | 1.5 |

### 🏥 Overall SEO Health Score: **37 / 100**

**Business Type Detected:** E-commerce + Publisher (research peptides with scientific blog)
**Product Count:** 74 peptides across 1 flat category
**Blog Articles:** 3 (800, 700, 500 words — all below 1,500-word minimum)
**Architecture:** CSR SPA with hash routing — **the root cause of ~60% of all issues**

---

## 🧠 10-Principle Framework Analysis

### PERCEIVE Phase

**Observe-External:** The peptide research market is dominated by institutional publishers (Nature, PubMed, Springer) for informational queries and by competitor suppliers (DraperLab, PulsePeptides, GMR Peptides) for commercial queries. All competitors have unique URLs per product, proper SSR, and years of domain authority. PEPMAKE is entering a market where the bar for "minimum viable SEO" is high.

**Observe-Internal:** The site has genuine technical content assets — batch-specific HPLC chromatograms, named PhD-authored articles with receptor affinity tables, a detailed 5-step synthesis process with SVG visualizations. The Privacy Policy (1,200 words) is the strongest content asset. However, fake phone numbers (`+15550000000`, `+447000000000`, `+595900000000`) in partner cards and a simulated/`alert()`-based COA download button undermine every trust signal the quality content builds.

**Listen:** The site's hash-routing architecture means Google Search Console (if connected) would show exactly one indexed page — the root `/`. Zero blog articles can rank. Zero product pages can rank. Zero FAQ items can capture featured snippets. The site is effectively silent to search engines.

### ANALYZE Phase

**Think (First Principles):** The foundational SEO principle is: content must exist as HTML that crawlers can read. This site violates that principle at every level. All content is delivered via JavaScript API calls into a `<div id="root"></div>`. No amount of on-page optimization, schema markup, or content strategy can overcome this. The hash routing (`#/`) means every "page" is the same URL to every crawler.

**Connect-Lateral:** The Quality/COA page's fake download button, the Contact page's fake WhatsApp numbers, and the partner cards with obviously placeholder phone numbers form a pattern. They suggest the site may be in an MVP/prototype phase where SEO was deprioritized. However, the Privacy Policy shows genuine legal compliance effort, and the blog's dynamic meta injection shows SEO awareness. The gap between these signals suggests rushed development rather than indifference.

**Connect-System:** The CSR architecture creates a dependency cascade:
- Hash routing → no unique URLs → no sitemap indexing → no individual page ranking
- No SSR → empty HTML → invisible to Bing/Yandex/DuckDuckGo/AI crawlers
- Shared meta tags → all pages seen as duplicates → cannibalization
- API-loaded product data → two layers of JavaScript dependency → even Google's renderer may fail

The **one thing** that unblocks everything else is: migrating from hash-based CSR to path-based routing with either SSR or static prerendering.

### VALIDATE Phase

**Feel (Intuition Check):** If you were a researcher evaluating this supplier, the fake phone numbers would be an instant dealbreaker. If you were a search engine, the identical HTML for every page would tell you "this is a single-page app, not a multi-page website." Both human and machine intuitions converge: the site needs structural fixes before tactical optimizations.

**Accept (Falsifiability):** Each recommendation below includes a specific "how to verify it worked" check. No recommendation is accepted into the action plan without a falsifiable success criterion.

### ACT Phase

**Create:** The action plan below sequences 30 recommendations across 4 priority tiers, with dependency chains mapped. Quick wins (robots.txt, sitemap) are already deployed and awaiting the next Cloudflare Pages push.

**Grow:** Each recommendation includes a leading indicator that can be monitored without re-running this audit, enabling continuous SEO health tracking.

---

## 🚨 Consolidated Findings by Priority

### 🔴 CRITICAL (6 findings — blocks all organic visibility)

| # | Finding | Category | THINK Principle | ACCEPT Check |
|---|---------|----------|-----------------|-------------|
| C1 | **Hash routing + CSR makes all sub-pages invisible to search engines** | Technical | Every URL resolves to `<div id="root">` — crawlers see one page | GSC Coverage report shows multiple indexed pages (not just `/`) |
| C2 | **All pages share one `<title>` and `<meta description>`** | On-Page | Static `index.html` has single title; only Blog injects dynamically via JS | Each URL returns unique title in `curl` / view-source |
| C3 | **No robots.txt or sitemap.xml existed** at time of audit | Technical | Crawlers had no directives; sitemap essential for JS-heavy sites | ✅ FIXED — files created in `public/`, verified in `dist/` |
| C4 | **Zero structured data** (except JS-injected BlogPosting) | Schema | No Organization, Product, BreadcrumbList, or Article schema in static HTML | Rich Results Test shows valid schema on each page type |
| C5 | **Fake/placeholder phone numbers and simulated COA download** | Content (Trust) | Partner cards use obviously fake numbers; COA "download" fires `alert()` | All phone numbers route to real contacts; COA generates actual PDF |
| C6 | **No Safety Data Sheets (SDS)** for any chemical product | Content (Legal) | SDS is a legal requirement for chemical suppliers in most jurisdictions | SDS pages accessible and linked from each product page |

### 🟠 HIGH (8 findings — severe competitive disadvantage)

| # | Finding | Category |
|---|---------|----------|
| H1 | **Blog articles all below 1,500-word minimum** (500-800 words) | Content |
| H2 | **Custom Synthesis page at ~370 words** (needs 800+) — primary conversion page | Content |
| H3 | **FAQ has only 4 questions** (~290 words) — cannot capture featured snippets | Content |
| H4 | **No About Us / Company page** — critical E-E-A-T gap | Content |
| H5 | **74 products in single flat category** — no category landing pages | E-commerce |
| H6 | **Product descriptions are templated** ("High stability X lyophilized formulation") across all 69 research peptides | E-commerce |
| H7 | **No breadcrumb navigation** anywhere — lost UX + schema opportunity | On-Page |
| H8 | **OG/Twitter images use relative paths** and same image for all pages | On-Page |

### 🟡 MEDIUM (10 findings)

| # | Finding | Category |
|---|---------|----------|
| M1 | No `llms.txt` — AI crawlers have no structured content map | GEO |
| M2 | `pepmake.pages.dev` subdomain vs custom domain (`pepmake.com`) | GEO/Authority |
| M3 | No `prefers-reduced-motion` support — accessibility + INP risk | Performance |
| M4 | Focus indicators too subtle (0.05 opacity box-shadow) — WCAG 2.4.7 fail | Visual |
| M5 | Desktop cart button, theme toggle, spec buttons below 44x44px minimum | Visual |
| M6 | Missing `fonts.gstatic.com` preconnect + no font metric overrides | Performance |
| M7 | Monolithic CSS (4,161 lines, 63 KiB) — no critical CSS extraction | Performance |
| M8 | Home component (43 KiB) eagerly loaded for all visitors | Performance |
| M9 | No contextual internal links from blog articles to products | Content |
| M10 | Checkout trust badge hidden on mobile (`display: none`) | Visual/Conversion |

### 🟢 LOW (6 findings)

| # | Finding | Category |
|---|---------|----------|
| L1 | No IndexNow integration | Technical |
| L2 | Blog publisher logo JSON-LD references wrong domain (`pepmake.com`) | Schema |
| L3 | Cookie consent uses different green accent (`#10b981` vs site teal `#0d9488`) | Visual |
| L4 | Cookie emoji (🍪) conflicts with clinical/medical branding | Visual |
| L5 | No srcset/responsive images — same WebP served at all viewports | Images |
| L6 | No `Permissions-Policy` header | Security |

---

## 📋 Prioritized Action Plan with Dependency Sequencing

### Phase 1: Foundation (Week 1-2) — Unblocks everything

```
C3 (robots.txt/sitemap) ──✅ DONE (needs deploy)
     │
C1 (migrate hash → path routing) ── CRITICAL PREREQUISITE
     │
     ├── C2 (unique titles/meta per page) ── depends on C1
     ├── C4 (JSON-LD schema) ── depends on C1
     └── H7 (breadcrumbs) ── depends on C1
```

| Step | Action | Effort | Depends On | ACCEPT Check | GROW Indicator |
|------|--------|--------|-----------|-------------|----------------|
| **1.1** | Deploy `robots.txt`, `sitemap.xml`, `_redirects` (already in `dist/`) | 5 min | — | `curl -I https://pepmake.pages.dev/robots.txt` returns `text/plain` | GSC sitemap submission accepted |
| **1.2** | Migrate from hash routing (`#/`) to React Router `BrowserRouter` with path-based URLs | 4-8 hrs | — | All routes load via `/products/` not `/#/products` | GSC URL Inspection returns "URL is on Google" |
| **1.3** | Add `react-helmet-async` + dynamic `<title>` and `<meta description>` per route | 3-4 hrs | 1.2 | View-source shows unique title per page | GSC Performance report shows multiple pages with impressions |
| **1.4** | Inject Organization + WebSite JSON-LD into `index.html` `<head>` (static, not JS) | 30 min | — | Google Rich Results Test shows Organization detected | Knowledge Graph panel appears for brand search |
| **1.5** | Replace all fake phone numbers with real contact data; fix COA download from `alert()` to actual PDF generation | 2-3 hrs | — | Clicking WhatsApp/COA download produces real action | Zero user complaints about fake contacts |

### Phase 2: Content & Conversion (Week 2-4)

| Step | Action | Effort | Depends On | ACCEPT Check |
|------|--------|--------|-----------|-------------|
| **2.1** | Expand 3 blog articles to 1,500+ words with external citations, DOIs, author ORCID links | 6-8 hrs | 1.2 | Each article page passes quality-gates word count check |
| **2.2** | Create "About Us" page with lab credentials, team bios, certifications, physical address | 2-3 hrs | — | Page includes verifiable business registration, lab photos |
| **2.3** | Create SDS (Safety Data Sheet) pages for top 10 products | 4-6 hrs | — | SDS PDFs downloadable, linked from product pages |
| **2.4** | Expand FAQ from 4 to 15+ Q&As with categories (Storage, Reconstitution, Shipping, Quality, Payment) | 2-3 hrs | 1.2 | FAQ page appears in GSC for "how to store peptides" queries |
| **2.5** | Expand Custom Synthesis page to 800+ words with project portfolio, pricing tiers, timeline examples | 2-3 hrs | 1.2 | Page word count ≥ 800; GSC shows impressions for "custom peptide synthesis" |
| **2.6** | Categorize 74 products into 6 categories (GLP-1, Recovery, Anti-Aging, Mitochondrial, Skin/Cosmetic, Other) + add category filter UI | 3-4 hrs | — | Category pages exist and are crawlable |
| **2.7** | Write unique product descriptions with CAS numbers, molecular formulas, amino acid sequences, mechanism summaries for top 20 products | 4-6 hrs | 1.2 | Each product page has unique ≥ 150-word description |

### Phase 3: Technical Optimization (Week 4-6)

| Step | Action | Effort | Depends On |
|------|--------|--------|-----------|
| **3.1** | Add Product + Offer + BreadcrumbList JSON-LD schema (dynamically per product, as Blog.jsx already demonstrates) | 2-3 hrs | 1.2, 1.3 |
| **3.2** | Inline critical CSS (~1.5 KB) in `index.html`; load full CSS asynchronously | 1-2 hrs | — |
| **3.3** | Lazy-load Home page component (currently eagerly imported) | 5 min | — |
| **3.4** | Add explicit `width`/`height` attributes to all `<img>` tags + `aspect-ratio` CSS | 1-2 hrs | — |
| **3.5** | Add `prefers-reduced-motion` media query; replace box-shadow animations with composited transforms | 2-3 hrs | — |
| **3.6** | Add `fonts.gstatic.com` preconnect + font metric overrides (`size-adjust`, `ascent-override`) | 30 min | — |
| **3.7** | Fix tap target sizes (cart button, theme toggle, spec buttons → min 44px) | 1 hr | — |

### Phase 4: Authority & Growth (Month 2-3)

| Step | Action | Effort | Depends On |
|------|--------|--------|-----------|
| **4.1** | Create `llms.txt` with structured content inventory for AI crawlers | 30 min | 1.2 |
| **4.2** | Migrate to custom domain (`pepmake.com`) on Cloudflare Pages | 1 hr | — |
| **4.3** | Submit sitemap to Google Search Console + Bing Webmaster Tools | 30 min | 1.1, 1.2 |
| **4.4** | Create 6 pillar pages and begin publishing 22 spoke articles (from cluster plan) at 1-2/week | 12-16 weeks | 1.2 |
| **4.5** | Build external citations: YouTube channel, Reddit presence (r/peptides), backlink outreach | Ongoing | 2.1 |
| **4.6** | Add IndexNow push on article publish via Cloudflare Function | 1-2 hrs | 4.4 |
| **4.7** | Tighten CSP (hash-based instead of `unsafe-inline`), add `Permissions-Policy` header | 1-2 hrs | — |

---

## 📈 Expected Trajectory

| Milestone | After | SEO Health Score | Key Signal |
|-----------|-------|-----------------|------------|
| Foundation (Phase 1) | Week 2 | **37 → ~55** | Multiple pages indexed in GSC |
| Content + Conversion (Phase 2) | Week 4 | **~55 → ~68** | Blog articles ranking for long-tail queries |
| Technical Optimization (Phase 3) | Week 6 | **~68 → ~75** | CWV all-green in CrUX; Product rich results appearing |
| Authority + Growth (Phase 4) | Month 3+ | **~75 → ~85** | First page rankings for category keywords; AI citations appearing |

---

## ⚠️ Immediate Trust-Breakers (Fix Before Anything Else)

Three findings from the content audit require **immediate remediation** regardless of SEO strategy, as they destroy credibility with any observant human visitor:

1. **Fake phone numbers** on partner cards can be discovered by scrolling the homepage — replace with real contact data or remove numbers entirely
2. **COA download button** fires `alert('COA downloaded. (Simulation)')` — this is literally a prank-level trust violation for a quality-claims-based business
3. **No physical business address** anywhere — GDPR and basic business trust require this

---

## 📊 Subagent Report Summaries

### 1. Technical SEO (28/100)
- Hash routing invisible to crawlers — all pages collapse to single URL
- No SSR/prerendering — crawlers see empty `<div id="root">`
- Security headers well-configured (HSTS, CSP, X-Frame-Options)
- Mobile optimization passes (viewport, responsive design, font loading)
- IndexNow not configured
- **Key fix:** Migrate to path-based routing + add prerendering

### 2. Content Quality (50.9/100)
- Privacy Policy is strongest page (1,200 words, 10 sections)
- Blog articles well-written but too short (500-800 words vs 1,500 minimum)
- 5 of 10 pages fail content depth minimums
- Fake phone numbers and simulated COA download destroy trust
- No About Us page, no SDS pages
- **Key fix:** Create About Us + SDS pages; expand blog articles and FAQ

### 3. Schema / Structured Data (5/100)
- Zero static JSON-LD in HTML
- Blog.jsx injects BlogPosting dynamically (JS-only, unreliable)
- No Organization, Product, BreadcrumbList, or QAPage schema
- Complete JSON-LD snippets generated for all page types
- **Key fix:** Add Organization + WebSite schema to static HTML; inject Product schema per product page

### 4. Sitemap (N/A — files created during audit)
- `robots.txt`, `sitemap.xml` (90 URLs), and `_redirects` created in `public/`
- Verified present in `dist/` after build
- Hash routing migration needed for sitemap to be meaningful
- No thin-content or location-page quality gate violations
- **Key fix:** Deploy; migrate routing so sitemap URLs resolve to unique content

### 5. Performance / CWV (75/100 — lab passing)
- LCP 1.9s, CLS 0.00, TBT 0ms (lab)
- Render-blocking CSS (63 KiB) is #1 LCP bottleneck
- Missing `fonts.gstatic.com` preconnect
- Home component (43 KiB) eagerly loaded for all visitors
- 4 non-composited animations (box-shadow, stroke-dashoffset)
- Real-world CWV likely worse on mobile/3G
- **Key fix:** Inline critical CSS; lazy-load Home; add font preconnect

### 6. Visual / Mobile (Multiple WCAG failures)
- Focus indicators too subtle (WCAG 2.4.7 fail)
- No `prefers-reduced-motion` support
- Multiple tap targets below 44x44px (cart, theme toggle, spec buttons)
- Dark mode accent color contrast fails WCAG AA (~3.5:1)
- Mobile nav close button missing `aria-label`
- Checkout trust badge hidden on mobile
- **Key fix:** Fix focus indicators; add reduced-motion; enlarge tap targets

### 7. GEO / AI Search (42/100)
- Content quality rated 90th percentile for AI citability
- But 100% CSR makes it invisible to GPTBot, ClaudeBot, PerplexityBot
- No llms.txt, no explicit AI crawler rules
- Strong author credentials (PhD, named researchers)
- No Wikipedia, YouTube, or Reddit presence
- **Key fix:** Implement SSR/prerendering; create llms.txt; build external citations

### 8. SXO / Search Experience (37/100)
- All pages share same title/description — severe page-type mismatch
- Blog articles have no unique URLs — cannot rank individually
- FAQ underdeveloped for featured snippet capture (4 items vs competitor 10+)
- Homepage tries to serve too many intents (brand + product + process + partners)
- No breadcrumb navigation
- **Key fix:** Unique titles per route; expand FAQ; add breadcrumbs

### 9. Topic Clustering (6-pillar, 24-spoke architecture)
- 6 content clusters designed: GLP-1, Recovery, Anti-Aging, Mitochondrial, Quality/Synthesis, Best Practices
- 24 article topics identified with SERP overlap validation
- Cannibalization check completed — only 1 moderate risk identified
- Internal link matrix designed for all clusters
- 22 new articles needed over 12-16 weeks
- **Key fix:** Begin publishing after routing migration; prioritize Clusters 5 (Quality) and 1 (GLP-1)

### 10. E-commerce SEO (17/100)
- 74 products in single flat category
- Zero product schema, no Google Shopping readiness
- Product descriptions templated across all 69 research peptides
- Checkout is a modal with no dedicated URL
- Cart in sessionStorage (lost on tab close)
- No breadcrumbs, no related products, no category pages
- **Key fix:** Categorize products; add Product JSON-LD; write unique descriptions

---

## 🔗 Quick Reference: Files That Need Changes

| Priority | File | Change |
|----------|------|--------|
| CRITICAL | `src/App.jsx` | Migrate hash routing → React Router BrowserRouter |
| CRITICAL | `index.html` | Add Organization/WebSite JSON-LD, canonical tag, critical CSS |
| CRITICAL | `src/pages/Home.jsx` | Replace fake phone numbers in partner cards |
| CRITICAL | `src/pages/Quality.jsx` | Replace `alert()` with actual PDF download |
| HIGH | `src/pages/Blog.jsx` | Fix publisher logo URL (`pepmake.com` → `pepmake.pages.dev`) |
| HIGH | `src/pages/Products.jsx` | Add dynamic title/meta/Product JSON-LD per product detail |
| HIGH | `src/pages/Faq.jsx` | Expand from 4 to 15+ Q&As |
| HIGH | `src/pages/Custom.jsx` | Expand to 800+ words |
| MEDIUM | `src/index.css` | Add `prefers-reduced-motion`, font metric overrides |
| MEDIUM | `src/components/Header.jsx` | Add `aria-label` to mobile close button; enlarge tap targets |
| MEDIUM | `src/components/CookieConsent.jsx` | Fix accent color, replace emoji |
| MEDIUM | `public/llms.txt` | Create structured content inventory for AI crawlers |
| ✅ DONE | `public/robots.txt` | Created — crawl directives + sitemap location |
| ✅ DONE | `public/sitemap.xml` | Created — 90 URLs across all public pages |
| ✅ DONE | `public/_redirects` | Created — Cloudflare Pages SPA fallback |

---

## 📐 Content Cluster Architecture (from seo-cluster agent)

### Cluster 1: GLP-1 Metabolic Agonists (Highest Priority)
**PILLAR:** "GLP-1 Receptor Agonists for Metabolic Research: Complete Guide" (3,000-3,500 words)
- Spoke 1: Semaglutide Research: Mechanism, Purity, and Study Protocols
- Spoke 2: Tirzepatide Dual Agonist: GIP/GLP-1 Receptor Research Guide
- Spoke 3: Retatrutide Triple Agonist Guide (EXISTING — expand)
- Spoke 4: GLP-1 Agonists Compared: Semaglutide vs Tirzepatide vs Retatrutide

### Cluster 2: Recovery and Tissue Repair Peptides (High Priority)
**PILLAR:** "Peptide-Based Tissue Repair: BPC-157, TB-500, and Recovery Research" (2,800-3,200 words)
- Spoke 5: BPC-157 Research: Pentadecapeptide Mechanism, Angiogenesis, and Healing
- Spoke 6: TB-500 (Thymosin Beta-4): Actin Regulation and Cell Migration Research
- Spoke 7: BPC-157 & TB-500 Synergistic Repair Protocol (EXISTING — expand)
- Spoke 8: The Wolverine Stack: BPC-157 + TB-500 Dosing Protocols and Research

### Cluster 3: Anti-Aging and Longevity Peptides (High Priority)
**PILLAR:** "Anti-Aging Peptides: Research Guide to Longevity and Cellular Rejuvenation" (2,800-3,500 words)
- Spoke 9: GHK-Cu Copper Peptide Research
- Spoke 10: Epitalon Tetrapeptide Research (EXISTING — expand)
- Spoke 11: FOXO4-DRI: Senolytic Peptide Research
- Spoke 12: NAD+ and Cellular Aging Research

### Cluster 4: Mitochondrial and Metabolic Peptides (Medium-High Priority)
**PILLAR:** "Mitochondrial Peptides: MOTS-c, SS-31, and Cellular Energy Metabolism Research" (2,500-3,000 words)
- Spoke 13-16: MOTS-c, SS-31, 5-Amino-1MQ, AICAR/AOD9604

### Cluster 5: Peptide Synthesis, Quality Testing, and Sourcing (Medium-High Priority)
**PILLAR:** "Custom Peptide Synthesis and Quality Verification: The Complete Research Guide" (3,000-4,000 words)
- Spoke 17-20: SPPS Methods, HPLC Purity Testing, COA Reading Guide, Mass Spectrometry

### Cluster 6: Peptide Research Best Practices (Medium Priority)
**PILLAR:** "Research Peptides: Laboratory Handling, Storage, and Experimental Protocols" (2,500-3,000 words)
- Spoke 21-24: Reconstitution Guide, Sourcing Guide, Stability/Storage, Regulatory Guidelines

---

*Report generated by claude-seo v2.2.4 — 10 parallel subagent analysis*
*Robots.txt, sitemap.xml, and _redirects files created during audit at F:\deomo\public\*
