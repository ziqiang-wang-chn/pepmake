ALTER TABLE regional_partners ADD COLUMN record_type TEXT NOT NULL DEFAULT 'partner'
    CHECK (record_type IN ('partner', 'customer'));
ALTER TABLE regional_partners ADD COLUMN show_on_map INTEGER NOT NULL DEFAULT 1
    CHECK (show_on_map IN (0, 1));
ALTER TABLE regional_partners ADD COLUMN feedback_id TEXT;

UPDATE regional_partners SET show_on_map = 0
WHERE UPPER(TRIM(code)) NOT IN ('US','PY','GB','DE','IT','AE','SG','JP','BR','CO','AR','EC');

INSERT INTO regional_partners
    (id, name, title, code, country, region, record_type, feedback_id, sort_order)
VALUES ('map-joao', 'João', '', 'BR', 'Brazil', '', 'customer', 'fb-br-20261126', 20)
ON CONFLICT(id) DO NOTHING;
