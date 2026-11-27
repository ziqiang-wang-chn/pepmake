-- Final English-only cleanup for article publishing.
--
-- Run after migrate-article-publication-en-only.sql when applying this to an
-- existing database. It removes the now-unused translation table, narrows the
-- queue item locale to English, and adds the `cancelled` state used by the
-- admin cancel button (the original CHECK constraint omitted it).
--
-- This migration is intentionally separate from the earlier data migration so
-- it remains safe to apply once to production.

PRAGMA defer_foreign_keys = ON;

DROP TRIGGER IF EXISTS article_publication_commit;
DROP TABLE IF EXISTS article_publication_items_en_new;
DROP TABLE IF EXISTS article_publications_clean_new;

CREATE TABLE article_publications_clean_new (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('queued', 'ready', 'failed', 'published', 'cancelled')),
    error TEXT,
    lease_until INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO article_publications_clean_new (id, status, error, lease_until, created_at)
SELECT id, status, error, lease_until, created_at FROM article_publications;

CREATE TABLE article_publication_items_en_new (
    publication_id TEXT NOT NULL REFERENCES article_publications_clean_new(id) ON DELETE CASCADE,
    slug TEXT NOT NULL,
    locale TEXT NOT NULL CHECK (locale = 'en'),
    content_json TEXT,
    error TEXT,
    prompt_version TEXT,
    model TEXT,
    started_at TEXT,
    PRIMARY KEY (publication_id, slug, locale)
);

INSERT INTO article_publication_items_en_new
    (publication_id, slug, locale, content_json, error, prompt_version, model, started_at)
SELECT publication_id, slug, locale, content_json, error, prompt_version, model, started_at
FROM article_publication_items
WHERE locale = 'en';

DROP TABLE article_publication_items;
DROP TABLE IF EXISTS article_translations;
DROP TABLE article_publications;

ALTER TABLE article_publications_clean_new RENAME TO article_publications;
ALTER TABLE article_publication_items_en_new RENAME TO article_publication_items;

CREATE TRIGGER article_publication_commit
BEFORE UPDATE OF status ON article_publications
WHEN NEW.status = 'published' AND OLD.status <> 'published'
BEGIN
    SELECT RAISE(ABORT, 'publication incomplete')
    WHERE OLD.status <> 'ready' OR NOT EXISTS (
        SELECT 1 FROM article_publication_items WHERE publication_id = NEW.id
    ) OR EXISTS (
        SELECT slug FROM article_publication_items WHERE publication_id = NEW.id
        GROUP BY slug HAVING COUNT(*) <> 1
    ) OR EXISTS (
        SELECT 1 FROM article_publication_items
        WHERE publication_id = NEW.id AND (content_json IS NULL OR error IS NOT NULL)
    );
    SELECT RAISE(ABORT, 'article changed after staging')
    WHERE EXISTS (
        SELECT 1 FROM article_publication_items AS item
        LEFT JOIN articles AS a ON a.id = json_extract(item.content_json, '$.id')
        WHERE item.publication_id = NEW.id AND item.locale = 'en'
        AND (a.id IS NOT json_extract(item.content_json, '$.id')
            OR a.editor_updated_at IS NOT json_extract(item.content_json, '$.editor_updated_at'))
    );
    UPDATE articles SET slug = source.slug,
        title = json_extract(source.content_json, '$.title'),
        excerpt = json_extract(source.content_json, '$.excerpt'),
        content = json_extract(source.content_json, '$.content'),
        cover_image = json_extract(source.content_json, '$.cover_image'),
        cover_alt = json_extract(source.content_json, '$.cover_alt'),
        search_description = json_extract(source.content_json, '$.search_description'),
        seo_title = json_extract(source.content_json, '$.seo_title'),
        seo_keywords = json_extract(source.content_json, '$.seo_keywords'),
        related_products = json_extract(source.content_json, '$.related_products'),
        faq_json = json_extract(source.content_json, '$.faq_json'),
        indexable = json_extract(source.content_json, '$.indexable'),
        editor_updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
        is_published = 1, published_at = COALESCE(articles.published_at, CURRENT_TIMESTAMP)
    FROM article_publication_items AS source
    WHERE source.publication_id = NEW.id AND source.locale = 'en'
        AND articles.id = json_extract(source.content_json, '$.id');
    INSERT INTO articles (slug, title, excerpt, content, cover_image, cover_alt, search_description,
        seo_title, seo_keywords, related_products, faq_json, indexable, author, is_published, published_at, editor_updated_at)
    SELECT slug, json_extract(content_json, '$.title'), COALESCE(json_extract(content_json, '$.excerpt'), ''),
        json_extract(content_json, '$.content'), json_extract(content_json, '$.cover_image'),
        json_extract(content_json, '$.cover_alt'), json_extract(content_json, '$.search_description'),
        json_extract(content_json, '$.seo_title'), json_extract(content_json, '$.seo_keywords'),
        json_extract(content_json, '$.related_products'), json_extract(content_json, '$.faq_json'),
        COALESCE(json_extract(content_json, '$.indexable'), 1),
        'PEPMAKE Research Team', 1, CURRENT_TIMESTAMP, strftime('%Y-%m-%dT%H:%M:%fZ','now')
    FROM article_publication_items WHERE publication_id = NEW.id AND locale = 'en'
        AND json_extract(content_json, '$.id') IS NULL;
END;
