import type { RunRecord } from "../repositories/run.repo";
import type { TaskRecord } from "../repositories/task.repo";
import type { LogLevel } from "../repositories/taskLog.repo";

// What every step handler receives
export interface TaskContext {
  run: RunRecord;
  task: TaskRecord;
  log: (level: LogLevel, message: string) => Promise<void>;
}

export type StepHandler = (ctx: TaskContext) => Promise<void>;