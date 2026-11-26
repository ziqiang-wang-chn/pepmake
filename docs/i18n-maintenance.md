# Internationalisation — maintenance guide

The public site runs in five languages: **English (source)**, Spanish, Brazilian Portuguese, French and German.
English is the only source language; every other locale is a translation of an English artifact.

## Where each piece lives

| Concern | File |
| --- | --- |
| Language list, URL prefixes, `hreflang` and `<html lang>` mapping | `src/config/locales.js` |
| UI strings | `src/i18n/{en,es,pt,fr,de}.js` |
| Provider, `t()`, language switcher, root-language detection | `src/i18n/index.jsx` |
| Category titles / intros | `content/category-meta.json` (read through `src/data/categoryMeta.js`) |
| Product short descriptions | `content/product-descriptions.json` + `.{es,pt,fr,de}.json` |
| Terminology rules for machine translation | `content/translation-glossary.json` |
| Article translation prompt + validation | `functions/_utils/article-translation.js` |
| Article publication (five-language commit) | `sql/migrate-article-publication*.sql`, `functions/_utils/article-publication.js` |
| Historical backfill (missing / stale translations) | `functions/_utils/article-backfill.js`, `scripts/backfill-article-translations.mjs` |
| SEO alternates, sitemap, snapshots | `src/App.jsx`, `public/sitemap.xml`, `scripts/expand-sitemap-locales.mjs`, `scripts/prerender.cjs` |

`src/config/locales.js` is the single source of truth. Do not hard-code `es`, `pt`, `fr` or `de`
anywhere else: derive route lists, prefix regexes and language switcher entries from `LOCALES`.

## Adding a sixth language

1. Add an entry to `LOCALES` in `src/config/locales.js` (`code`, `prefix`, `htmlLang`, `label`, `englishName`).
2. Create `src/i18n/<code>.js` by copying `en.js`; translate every value. Then run
   `node scripts/check-i18n.mjs` — it fails the build (`exit 1`) while any key is missing, empty or extra.
3. Add the locale key to `content/category-meta.json` and to each `content/product-descriptions.<code>.json`.
4. Extend `translationLocales` in `functions/_utils/article-translation.js` with the English name of the
   language and the localized output rules; extend `mustKeep` / `preferredTerms` in
   `content/translation-glossary.json` when the new language has its own conventions.
5. Add the locale to the article publication CHECK constraint and commit trigger
   (`sql/migrate-article-publication-add-<code>.sql`) and to `articleLocales`.
6. Re-run `node scripts/expand-sitemap-locales.mjs` so `public/sitemap.xml` advertises the new alternate,
   then `npx vite build` and `node scripts/prerender.cjs` (production target by default).

The URL contract stays `/es/...`, `/pt/...`, `/fr/...`, `/de/...`; English has no prefix. Portuguese is
served with `hreflang="pt"` and `<html lang="pt-BR">`.

## Publishing an article in five languages

`/blogadm` (Chinese admin UI) writes one English article and, on publish, asks the Worker to generate
Spanish, Portuguese, French and German translations. Publication is a single transaction: five
`article_translations` rows and five `article_publication_items` for the same publication id. The trigger
`article_publication_commit` refuses any publication that does not carry exactly five locales, so a
partial commit cannot be published.

Translations must keep: the terminology list (`content/translation-glossary.json`), FAQ pairs, Markdown
structure, numbers/units and every professional abbreviation (COA, HPLC, LC-MS, CAS, SKU, RUO, GMP, ...).
`glossaryViolations()` rejects a translation that drops a required abbreviation.

## Translating older articles

Articles published before Portuguese existed have no `article_translations` rows. Use the
“历史文章补译” panel in `/blogadm`:

- **重新扫描缺译文章** → `GET /api/pepadm?translation-gaps` returns articles whose translations are
  missing or older than the English edit (`stale`).
- **补译 5 条 / 补译 20 条** → `POST /api/pepadm {action:'backfill-translations', limit}` creates a new
  publication row and writes only the missing locale rows; existing translations are never overwritten.
  Requires `DEEPSEEK_API_KEY` in the Worker environment (503 otherwise).

Offline report / dry run: `node scripts/backfill-article-translations.mjs --write-report` writes
`reports/article-translation-gaps.json`; `--apply --limit N` performs the backfill.

## SEO rules

- Every public page emits `rel=canonical` plus `hreflang` for all five locales and `x-default`.
- Localized product detail pages still carry English editorial copy: they are served with
  `noindex, follow` (meta + `X-Robots-Tag`) and their canonical points at the English URL.
- Article translations are indexed at their own localized URL (`/fr/blog/<slug>`); an untranslated slug
  returns a real 404 instead of an SPA shell.
- `public/sitemap.xml` lists localized static pages (five locales), English product pages and blog URLs;
  the D1-backed article sitemap adds published translations.
- Root `/` detects the browser language once (`localStorage pepmake_lang` → `navigator.languages` →
  `navigator.language` → English) and replaces the URL. Crawler snapshots are always English.

## Local workflow

```powershell
# 1. Local test database (sqlite, built from schema + seed SQL — never from production)
node scripts/local-db.mjs            # writes data/pepmake-local.sqlite
node scripts/local-db.mjs --stats    # row counts per table

# 2. Build (never `npm run build` locally — its second step snapshots https://pepmake.com)
npx vite build

# 3. Serve the built site with the local D1 binding
npx wrangler pages dev dist --port 8788 --d1 DB=pepmake-db

# 4. Browser self-test (Playwright + installed Chrome)
node scripts/chrome-self-test.mjs
```

`wrangler pages dev` keeps its own D1 file under `.wrangler/state/v3/d1/`. To point it at the local
database, copy `data/pepmake-local.sqlite` over every `*.sqlite` in that folder **while the dev server is
stopped**. `wrangler d1 execute --local --file=...` cannot be used for `sql/schema.sql` (it splits the file
and trips over the multi-statement schema).

The edge cache in `.wrangler/state/v3/cache` survives restarts: a stale prerender snapshot can therefore
shadow a fresh build (that is what produced the “root redirect only worked for Spanish” symptom during
the five-language rollout). Delete `.wrangler/state/v3/cache` whenever snapshots were regenerated.

## Prerender notes

- Production: `npm run build` (`vite build` + `prerender.cjs` against `https://pepmake.com`).
- Local: `PRERENDER_BASE_URL=http://127.0.0.1:8788 node scripts/prerender.cjs`.
- Snapshot route list is written to `functions/_utils/prerender-routes.js`; only produced snapshots are
  registered, so a route without a snapshot falls back to the SPA shell.
- A sitemap URL whose product or category no longer exists is reported and skipped. On the reduced local
  dataset this also requires `PRERENDER_SKIP_UNAVAILABLE=1`; production runs stay strict and fail the
  build so a broken page is never silently shipped.

## Removed dead code

The legacy checkout modal in `src/App.jsx` (`isCheckoutOpen`) had no setter anywhere in the code base —
it could never open — so it was deleted instead of translated. `/checkout` is the only checkout surface.
