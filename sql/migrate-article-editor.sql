ALTER TABLE articles ADD COLUMN editor_updated_at TEXT;
ALTER TABLE articles ADD COLUMN cover_alt TEXT;
ALTER TABLE articles ADD COLUMN search_description TEXT;
ALTER TABLE articles ADD COLUMN seo_title TEXT;
ALTER TABLE articles ADD COLUMN indexable INTEGER NOT NULL DEFAULT 1 CHECK (indexable IN (0, 1));

CREATE TABLE article_slug_aliases (
    slug TEXT PRIMARY KEY,
    article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE
);

CREATE TRIGGER articles_reserve_slug_insert BEFORE INSERT ON articles
WHEN EXISTS (SELECT 1 FROM article_slug_aliases WHERE slug = NEW.slug)
BEGIN
    SELECT RAISE(ABORT, 'article slug reserved');
END;

CREATE TRIGGER articles_reserve_slug_update BEFORE UPDATE OF slug ON articles
WHEN EXISTS (SELECT 1 FROM article_slug_aliases WHERE slug = NEW.slug AND article_id <> OLD.id)
BEGIN
    SELECT RAISE(ABORT, 'article slug reserved');
END;

CREATE TRIGGER articles_keep_old_slug AFTER UPDATE OF slug ON articles
WHEN OLD.slug <> NEW.slug AND (OLD.is_published = 1 OR OLD.published_at IS NOT NULL)
BEGIN
    INSERT OR IGNORE INTO article_slug_aliases (slug, article_id) VALUES (OLD.slug, OLD.id);
END;

UPDATE articles SET published_at = created_at WHERE is_published = 1 AND NULLIF(published_at, '') IS NULL;
