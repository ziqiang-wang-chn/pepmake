-- COA certificate records served by /api/coa-manifest.
-- product_id is nullable: a COA may identify a supplier product that has not
-- yet been published as a catalog product page. The frontend only renders a
-- product-page link when product_id and catalog_linked are both present.
CREATE TABLE IF NOT EXISTS coa_records (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL DEFAULT 'image',
    product_id TEXT,
    product_name TEXT NOT NULL,
    abbreviation TEXT,
    category TEXT,
    coa_code TEXT NOT NULL,
    strength TEXT,
    batch TEXT,
    purity_note TEXT,
    purity TEXT,
    net_content TEXT,
    reported TEXT,
    verified INTEGER NOT NULL DEFAULT 1,
    catalog_linked INTEGER NOT NULL DEFAULT 0,
    report_type TEXT NOT NULL DEFAULT 'factory_coa',
    lab TEXT,
    lab_report_id TEXT,
    lab_result TEXT,
    claim_evidence INTEGER NOT NULL DEFAULT 1,
    review_reason TEXT,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_coa_records_product ON coa_records(product_id);
CREATE INDEX IF NOT EXISTS idx_coa_records_code ON coa_records(coa_code);
CREATE INDEX IF NOT EXISTS idx_coa_records_sort ON coa_records(sort_order, product_name);
