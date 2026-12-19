import { pool } from "../db/pool";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface RunLogRow {
  id: string;
  step_name: string;
  level: LogLevel;
  message: string;
  created_at: Date;
}

export async function add(
  taskId: string,
  level: LogLevel,
  message: string
): Promise<void> {
  await pool.query(
    `INSERT INTO task_logs (task_id, level, message) VALUES ($1, $2, $3)`,
    [taskId, level, message]
  );
}

export async function listByRun(runId: string): Promise<RunLogRow[]> {
  const { rows } = await pool.query<RunLogRow>(
    `SELECT l.id, t.step_name, l.level, l.message, l.created_at
     FROM task_logs l
     JOIN tasks t ON t.id = l.task_id
     WHERE t.run_id = $1
     ORDER BY l.created_at, l.id`,
    [runId]
  );
  return rows;
}