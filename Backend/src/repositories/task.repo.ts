import { pool } from "../db/pool";

export interface TaskRecord {
  id: string;
  run_id: string;
  step_name: string;
  order_index: number;
  status: string;
  attempts: number;
  max_attempts: number;
  queue_job_id: string | null;
  error: string | null;
  created_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
}

const COLUMNS =
  "id, run_id, step_name, order_index, status, attempts, max_attempts, queue_job_id, error, created_at, started_at, finished_at";

export async function findById(id: string): Promise<TaskRecord | null> {
  const { rows } = await pool.query<TaskRecord>(
    `SELECT ${COLUMNS} FROM tasks WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function listByRun(runId: string): Promise<TaskRecord[]> {
  const { rows } = await pool.query<TaskRecord>(
    `SELECT ${COLUMNS} FROM tasks WHERE run_id = $1 ORDER BY order_index`,
    [runId]
  );
  return rows;
}

export async function findNext(
  runId: string,
  afterIndex: number
): Promise<TaskRecord | null> {
  const { rows } = await pool.query<TaskRecord>(
    `SELECT ${COLUMNS} FROM tasks
     WHERE run_id = $1 AND order_index > $2
     ORDER BY order_index LIMIT 1`,
    [runId, afterIndex]
  );
  return rows[0] ?? null;
}

export async function markQueued(id: string): Promise<void> {
  await pool.query(`UPDATE tasks SET status = 'queued' WHERE id = $1`, [id]);
}

export async function markRunning(id: string, attempt: number): Promise<void> {
  await pool.query(
    `UPDATE tasks
     SET status = 'running', attempts = $2, error = NULL,
         started_at = COALESCE(started_at, now())
     WHERE id = $1`,
    [id, attempt]
  );
}

export async function markSucceeded(id: string): Promise<void> {
  await pool.query(
    `UPDATE tasks SET status = 'succeeded', finished_at = now() WHERE id = $1`,
    [id]
  );
}

export async function markRetrying(id: string, error: string): Promise<void> {
  await pool.query(
    `UPDATE tasks SET status = 'retrying', error = $2 WHERE id = $1`,
    [id, error]
  );
}

export async function markFailed(id: string, error: string): Promise<void> {
  await pool.query(
    `UPDATE tasks SET status = 'failed', error = $2, finished_at = now() WHERE id = $1`,
    [id, error]
  );
}