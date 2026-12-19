import { randomUUID } from "crypto";
import { pool } from "../db/pool";

export interface RunRecord {
  id: string;
  user_id: string;
  job_type: string;
  input_file_id: string | null;
  input: Record<string, unknown>;
  status: string;
  progress: number;
  error: string | null;
  created_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
}

const COLUMNS =
  "id, user_id, job_type, input_file_id, input, status, progress, error, created_at, started_at, finished_at";

// Creates the run and all its tasks in ONE transaction: all or nothing.
// The run and first task start as 'queued' so a fast worker can never
// have its 'running' status overwritten afterwards.
export async function createWithTasks(p: {
  userId: string;
  jobType: string;
  fileId: string | null;
  input: Record<string, unknown>;
  steps: string[];
  maxAttempts: number;
}): Promise<{ run: RunRecord; firstTaskId: string; firstStep: string }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const runResult = await client.query<RunRecord>(
      `INSERT INTO runs (user_id, job_type, input_file_id, input, status)
       VALUES ($1, $2, $3, $4, 'queued')
       RETURNING ${COLUMNS}`,
      [p.userId, p.jobType, p.fileId, JSON.stringify(p.input)]
    );
    const run = runResult.rows[0];

    let firstTaskId = "";
    for (let i = 0; i < p.steps.length; i++) {
      const taskId = randomUUID();
      if (i === 0) firstTaskId = taskId;
      await client.query(
        `INSERT INTO tasks (id, run_id, step_name, order_index, status, max_attempts, queue_job_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [taskId, run.id, p.steps[i], i, i === 0 ? "queued" : "pending", p.maxAttempts, taskId]
      );
    }

    await client.query("COMMIT");
    return { run, firstTaskId, firstStep: p.steps[0] };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function findById(id: string): Promise<RunRecord | null> {
  const { rows } = await pool.query<RunRecord>(
    `SELECT ${COLUMNS} FROM runs WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function findByIdForUser(
  id: string,
  userId: string
): Promise<RunRecord | null> {
  const { rows } = await pool.query<RunRecord>(
    `SELECT ${COLUMNS} FROM runs WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return rows[0] ?? null;
}

export async function listByUser(userId: string): Promise<RunRecord[]> {
  const { rows } = await pool.query<RunRecord>(
    `SELECT ${COLUMNS} FROM runs WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [userId]
  );
  return rows;
}

export async function markRunning(id: string): Promise<void> {
  await pool.query(
    `UPDATE runs
     SET status = 'running', started_at = COALESCE(started_at, now())
     WHERE id = $1 AND status IN ('pending', 'queued', 'running')`,
    [id]
  );
}

// Progress = share of this run's tasks that have succeeded
export async function updateProgress(id: string): Promise<void> {
  await pool.query(
    `UPDATE runs SET progress = (
       SELECT COALESCE(100 * count(*) FILTER (WHERE status = 'succeeded') / NULLIF(count(*), 0), 0)
       FROM tasks WHERE run_id = $1
     )::smallint
     WHERE id = $1`,
    [id]
  );
}

export async function markSucceeded(id: string): Promise<void> {
  await pool.query(
    `UPDATE runs SET status = 'succeeded', progress = 100, finished_at = now() WHERE id = $1`,
    [id]
  );
}

export async function markFailed(id: string, error: string): Promise<void> {
  await pool.query(
    `UPDATE runs SET status = 'failed', error = $2, finished_at = now() WHERE id = $1`,
    [id, error]
  );
}