-- Up Migration

CREATE TABLE sales_records (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_id      UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  order_id    TEXT,
  order_date  DATE,
  product     TEXT,
  category    TEXT,
  customer_id TEXT,
  quantity    INT,
  unit_price  NUMERIC(12, 2),
  total       NUMERIC(12, 2),
  region      TEXT,
  status      TEXT
);

CREATE INDEX idx_sales_run ON sales_records(run_id);
CREATE INDEX idx_sales_run_date ON sales_records(run_id, order_date);

CREATE TABLE schedules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_type        TEXT NOT NULL,
  input           JSONB NOT NULL DEFAULT '{}',
  cron_expression TEXT NOT NULL,
  next_run_at     TIMESTAMPTZ NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_schedules_due ON schedules(next_run_at) WHERE active;

-- Down Migration

DROP TABLE schedules;
DROP TABLE sales_records;