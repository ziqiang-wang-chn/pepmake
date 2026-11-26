CREATE TABLE IF NOT EXISTS article_slug_aliases (
    slug TEXT PRIMARY KEY,
    article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE
);

CREATE TRIGGER IF NOT EXISTS articles_reserve_slug_insert BEFORE INSERT ON articles
WHEN EXISTS (SELECT 1 FROM article_slug_aliases WHERE slug = NEW.slug)
BEGIN
    SELECT RAISE(ABORT, 'article slug reserved');
END;

CREATE TRIGGER IF NOT EXISTS articles_reserve_slug_update BEFORE UPDATE OF slug ON articles
WHEN EXISTS (SELECT 1 FROM article_slug_aliases WHERE slug = NEW.slug AND article_id <> OLD.id)
BEGIN
    SELECT RAISE(ABORT, 'article slug reserved');
END;

CREATE TRIGGER IF NOT EXISTS articles_keep_old_slug AFTER UPDATE OF slug ON articles
WHEN OLD.slug <> NEW.slug AND (OLD.is_published = 1 OR OLD.published_at IS NOT NULL)
BEGIN
    INSERT OR IGNORE INTO article_slug_aliases (slug, article_id) VALUES (OLD.slug, OLD.id);
END;

CREATE TABLE IF NOT EXISTS article_publications (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('queued', 'ready', 'failed', 'published')),
    error TEXT,
    lease_until INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS article_publication_items (
    publication_id TEXT NOT NULL REFERENCES article_publications(id) ON DELETE CASCADE,
    slug TEXT NOT NULL,
    locale TEXT NOT NULL CHECK (locale IN ('en', 'es', 'fr', 'de')),
    content_json TEXT,
    error TEXT,
    prompt_version TEXT,
    model TEXT,
    started_at TEXT,
    PRIMARY KEY (publication_id, slug, locale)
);

CREATE TABLE IF NOT EXISTS article_translations (
    article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    locale TEXT NOT NULL CHECK (locale IN ('es', 'fr', 'de')),
    content_json TEXT NOT NULL,
    publication_id TEXT NOT NULL REFERENCES article_publications(id),
    PRIMARY KEY (article_id, locale)
);

CREATE TRIGGER IF NOT EXISTS article_publication_commit
BEFORE UPDATE OF status ON article_publications
WHEN NEW.status = 'published' AND OLD.status <> 'published'
BEGIN
    SELECT RAISE(ABORT, 'publication incomplete')
    WHERE OLD.status <> 'ready' OR NOT EXISTS (
        SELECT 1 FROM article_publication_items WHERE publication_id = NEW.id
    ) OR EXISTS (
        SELECT slug FROM article_publication_items WHERE publication_id = NEW.id
        GROUP BY slug HAVING COUNT(*) <> 4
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
    INSERT INTO article_translations (article_id, locale, content_json, publication_id)
    SELECT a.id, item.locale, item.content_json, NEW.id
    FROM article_publication_items AS item JOIN articles AS a ON a.slug = item.slug
    WHERE item.publication_id = NEW.id AND item.locale <> 'en'
    ON CONFLICT(article_id, locale) DO UPDATE SET content_json = excluded.content_json,
        publication_id = excluded.publication_id;
END;

