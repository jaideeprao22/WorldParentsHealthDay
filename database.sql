CREATE TABLE IF NOT EXISTS wphd_settings (
  id integer PRIMARY KEY CHECK (id = 1),
  zenodo_live boolean NOT NULL DEFAULT false
);
INSERT INTO wphd_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS wphd_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign integer NOT NULL CHECK (campaign >= 2026),
  country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
  kind text NOT NULL CHECK (kind IN ('visit', 'done')),
  relationship text CHECK (relationship IN
    ('mother','father','grandparent','another relative','neighbour','someone else')),
  visitor_code text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign, kind, visitor_code)
);
CREATE INDEX IF NOT EXISTS wphd_count_time ON wphd_counts (recorded_at DESC, id);

CREATE OR REPLACE VIEW wphd_totals AS
SELECT campaign, country,
       count(*) FILTER (WHERE kind = 'visit')::integer AS visits,
       count(*) FILTER (WHERE kind = 'done')::integer AS completed
FROM wphd_counts GROUP BY campaign, country;

CREATE TABLE IF NOT EXISTS wphd_limits (
  bucket text NOT NULL,
  slot integer NOT NULL CHECK (slot > 0),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (bucket, slot)
);
CREATE INDEX IF NOT EXISTS wphd_expiry ON wphd_limits (expires_at);

CREATE TABLE IF NOT EXISTS wphd_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign integer NOT NULL CHECK (campaign >= 2026),
  group_name varchar(120) NOT NULL,
  group_type text NOT NULL CHECK (group_type IN
    ('college','school','clinic','hospital','workplace','local group')),
  town varchar(80) NOT NULL,
  country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
  activity varchar(300) NOT NULL,
  participants integer NOT NULL CHECK (participants > 0),
  permission boolean NOT NULL CHECK (permission),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','hidden')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  submission_code text NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS wphd_group_review ON wphd_groups (status, submitted_at DESC, id);
