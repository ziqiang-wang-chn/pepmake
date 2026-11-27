-- English-only article publishing.
--
-- Removes the machine-translation stage from the publication queue and
-- rewrites the commit trigger so a task only has to carry the English item.
-- Existing translated rows and non-English queue items are deleted.

DROP TRIGGER IF EXISTS article_publication_commit;

DELETE FROM article_translations;
DELETE FROM article_publication_items WHERE locale <> 'en';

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
