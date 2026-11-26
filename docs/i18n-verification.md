# Five-language storefront — verification record

Date: 2026-11-27 · Repository: `F:\deomo` · Branch `master` (local only, **never pushed**)
Baseline rollback point: tag `five-lang-baseline` (`4d3b33d`); intermediate tag `wip-five-lang-1` (`b13c1f2`).

## What was verified, and how

| # | Item | Method | Result |
| --- | --- | --- | --- |
| 1 | Language config is the single source (`en/es/pt/fr/de`, `pt` → `hreflang pt`, `<html lang="pt-BR">`) | `src/config/locales.js` unit exercise (path parse, prefix build, browser tag matching) | pass |
| 2 | UI dictionaries complete in all five locales | `node scripts/check-i18n.mjs` | 689/689 keys × 5 locales, 0 missing, 0 empty, 0 extra |
| 3 | Build | `npx vite build` (clean `dist`) | pass (i18n chunk 331.96 kB) |
| 4 | Catalogue metadata | `content/category-meta.json` (16 categories × 5 locales), `content/product-descriptions.{es,pt,fr,de}.json` (60 × 4) | complete, no gaps |
| 5 | Article publication carries Portuguese | `node --test scripts/test-article-publication.mjs` | 3/3 pass (migration adds `pt`, trigger requires 5 locales) |
| 6 | Historical backfill writes only missing/stale locales | `node --test scripts/test-article-backfill.mjs` | 3/3 pass |
| 7 | Backfill inventory on the local database | `node scripts/backfill-article-translations.mjs --write-report` | 35 articles, 0 complete, 140 missing translations, 0 stale → `reports/article-translation-gaps.json` |
| 8 | Sitemap five-language expansion | `node scripts/expand-sitemap-locales.mjs --check` | 31 static paths × 5 = 155, + 60 English product pages, + 35 articles = **250 URLs, 930 `xhtml:link`, 155 `x-default`**, in sync |
| 9 | Prerender (five locales + `<html lang>` wait) | `PRERENDER_BASE_URL=http://127.0.0.1:8788 PRERENDER_SKIP_UNAVAILABLE=1 node scripts/prerender.cjs` | **240 snapshots** produced, 10 product URLs reported as absent from this dataset and skipped |
| 10 | Browser end-to-end | `node scripts/chrome-self-test.mjs` (Playwright + installed Chrome, `http://127.0.0.1:8788`) | **28/28 checks passed** → `reports/i18n-chrome-results.json`, screenshots in `reports/i18n-chrome/` |

### Chrome self-test coverage (28 assertions)

- Root `/` auto-detection: `es-MX → /es`, `pt-BR → /pt`, `fr-CA → /fr`, `de-CH → /de`, `ja-JP → stays /`, and a stored `pepmake_lang=de` preference winning over a Japanese browser.
- `/products` in all five locales: product cards render and `html lang` is `en / es / pt-BR / fr / de`; card copy differs between en↔pt and en↔de.
- `/fr/products`: canonical is `https://pepmake.com/fr/products`, alternates cover en/es/pt/fr/de + x-default, and the `pt` alternate uses the `/pt` prefix.
- `/de/products/retatrutide`: `robots = noindex, follow`, canonical points at `https://pepmake.com/products/retatrutide`.
- Localized category page (`/fr/category/glp-1-research`, `/de/...`): heading is translated (`Peptides de recherche GLP-1`, `GLP-1-Forschungspeptide`) and `html lang` matches.
- English article page renders; untranslated `/es/blog/<slug>` returns a real 404 (not an SPA shell).
- Sitemap served over HTTP still carries 155 `x-default` entries and `/pt/products`.
- `/api/products?locale=pt` and `?locale=de` return localized descriptions; unknown locale (`xx`) falls back to English.

## Defects found by this verification (all fixed)

1. **`/api/products` returned HTTP 500 for every request.** `functions/api/products.js` called a
   `LOCALIZED_DESCRIPTIONS` map that was never declared (the imports existed, the lookup object did not).
   Nothing in the build or in a static import check caught it; only the browser run did. Declared the map
   (`en/es/pt/fr/de` → description set) and re-verified: `?locale=pt` now returns
   “Retatrutida (LY3437943) é um peptídeo de pesquisa…”.
2. **Root language detection only worked for Spanish.** The dev server served a *prerender snapshot from
   the previous build* out of the Miniflare edge cache (cache key is `?build=<PRERENDER_BUILD>`, which
   only changes when `prerender.cjs` runs). That old snapshot loaded the old bundle, which only knew
   Spanish. Clearing `.wrangler/state/v3/cache` fixed it; the trap is documented in
   `docs/i18n-maintenance.md`, because the same cache survives `wrangler pages dev` restarts.
3. **`es is not defined` crashed every category page.** Three leftover Spanish ternaries survived the
   `t()` migration in `src/pages/CategoryPage.jsx`; the page threw on render (empty body). Replaced with
   `category.archivedReports` / `category.lotDocumentation` / `category.browseBatchCoa` — three new keys
   added to all five dictionaries (689 keys per locale).
4. **Prerender aborted on catalogue drift.** `public/sitemap.xml` lists production product slugs; the
   local seed catalogue has 10 products under different slugs (`tb-4` vs `tb-500`, `aod-9064` vs
   `aod-9604`, …). Those pages render “Product unavailable”, so the whole run died at route 160.
   `prerender.cjs` now reports and skips such routes (only snapshots that were produced are registered
   in `prerender-routes.js`), keeps failing loudly on real errors, and the skip behaviour is opt-in
   (`PRERENDER_SKIP_UNAVAILABLE=1`) so production builds stay strict.
5. **`expand-sitemap-locales.mjs --check` mis-read its own output.** The parser only understood
   `<loc><lastmod>` entries, so on an already-expanded sitemap it reported `static paths: 0` — re-running
   it in write mode would have destroyed the 155 static localized URLs. The parser now tolerates
   `<xhtml:link>` blocks, and `--check` compares the regenerated XML with the file and exits 1 when they
   differ. Verified: 31 × 5 + 60 + 35 = 250, “sitemap is up to date”.
6. Two self-test assertions were wrong, not the app: it compared the canonical against the product **id**
   (`RT`) instead of the **slug** (`retatrutide`), and it waited for `window.__PEPMAKE_ARTICLE__`, a global
   that only exists in prerender mode. Both now assert the real contract.

## Limits of this verification (stated honestly)

- **No production data was read or written.** Cloudflare D1 was never touched, nothing was deployed.
  The local database (`data/pepmake-local.sqlite`) is built from `sql/schema.sql` + the repository seed
  files, so it is *not* a copy of production: product slugs and category ids in the seed are older than
  the sitemap taxonomy, which is why 10 product URLs were skipped during the local prerender run.
- **No live machine translation was exercised.** There is no `DEEPSEEK_API_KEY` in this environment,
  so the translation service cannot be called. The publication and backfill paths are covered by unit
  tests with a mocked translator (`scripts/test-article-publication.mjs`, `scripts/test-article-backfill.mjs`),
  which verify the SQL contract (five locales, one publication, no overwrite of existing rows) but not
  translation quality. Quality rules are enforced by `content/translation-glossary.json`
  (`glossaryPrompt` / `glossaryViolations`), which is unit-tested with a Portuguese case.
- **Deployment was not attempted**, by instruction.

## Reproduce

```powershell
cd F:\deomo
node scripts/local-db.mjs                     # local sqlite fixture
npx vite build                                # never `npm run build` locally (it snapshots production)
npx wrangler pages dev dist --port 8788 --d1 DB=pepmake-db
node scripts/check-i18n.mjs
node --test scripts/test-article-publication.mjs
node --test scripts/test-article-backfill.mjs
node scripts/expand-sitemap-locales.mjs --check
$env:PRERENDER_BASE_URL="http://127.0.0.1:8788"; $env:PRERENDER_SKIP_UNAVAILABLE="1"
node scripts/prerender.cjs
node scripts/chrome-self-test.mjs
```
