CREATE TABLE dwell (
    created_at timestamptz NOT NULL DEFAULT now(),
    path text NOT NULL,
    dwell_ms double precision NOT NULL,
    scroll_pct double precision NOT NULL
);

ALTER TABLE dwell ENABLE ROW LEVEL SECURITY;

-- server login role; LOGIN and password set by hand
DO $$ BEGIN
    CREATE ROLE collector NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

GRANT INSERT ON dwell TO collector;
CREATE POLICY collector_insert ON dwell FOR INSERT TO collector WITH CHECK (true);
