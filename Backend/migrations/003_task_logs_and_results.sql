-- Up Migration

CREATE TABLE task_logs (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id    UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  level      TEXT NOT NULL DEFAULT 'info'
             CHECK (level IN ('debug', 'info', 'warn', 'error')),
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_task_logs_task_created ON task_logs(task_id, created_at);

CREATE TABLE results (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id     UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  data       JSONB,
  file_id    UUID REFERENCES files(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (data IS NOT NULL OR file_id IS NOT NULL)
);

CREATE INDEX idx_results_run_id ON results(run_id);

-- Down Migration

DROP TABLE results;
DROP TABLE task_logs;