import type { Job } from "bullmq";
import { enqueueTask } from "../queue/queues";
import type { TaskJobData } from "../queue/queues";
import * as runRepo from "../repositories/run.repo";
import * as taskRepo from "../repositories/task.repo";
import * as taskLogRepo from "../repositories/taskLog.repo";
import type { LogLevel } from "../repositories/taskLog.repo";
import { getHandler } from "./registry";

// Runs ONE step of a run, then queues the next step (or finishes the run)
export async function processTask(job: Job<TaskJobData>): Promise<void> {
  const { taskId } = job.data;
  const attempt = job.attemptsMade + 1;

  const task = await taskRepo.findById(taskId);
  if (!task) throw new Error(`Task not found: ${taskId}`);

  const run = await runRepo.findById(task.run_id);
  if (!run) throw new Error(`Run not found: ${task.run_id}`);

  await taskRepo.markRunning(taskId, attempt);
  await runRepo.markRunning(run.id);

  const log = (level: LogLevel, message: string) =>
    taskLogRepo.add(taskId, level, message);

  await log("info", `Step "${task.step_name}" started (attempt ${attempt})`);

  const handler = getHandler(run.job_type, task.step_name);
  await handler({ run, task, log });

  await taskRepo.markSucceeded(taskId);
  await runRepo.updateProgress(run.id);
  await log("info", `Step "${task.step_name}" completed`);

  const next = await taskRepo.findNext(run.id, task.order_index);
  if (next) {
    await taskRepo.markQueued(next.id);
    await enqueueTask(run.job_type, next.id, next.step_name);
  } else {
    await runRepo.markSucceeded(run.id);
  }
}

// Called after every failed attempt (BullMQ retries automatically before this
// is final). On the last attempt the task and the whole run are marked failed.
export async function handleFailure(
  job: Job<TaskJobData> | undefined,
  err: Error
): Promise<void> {
  if (!job) return;

  const { taskId } = job.data;
  const maxAttempts = job.opts.attempts ?? 1;
  const isFinal = job.attemptsMade >= maxAttempts;

  await taskLogRepo.add(
    taskId,
    "error",
    `Attempt ${job.attemptsMade}/${maxAttempts} failed: ${err.message}`
  );

  if (isFinal) {
    const task = await taskRepo.findById(taskId);
    await taskRepo.markFailed(taskId, err.message);
    if (task) {
      await runRepo.markFailed(
        task.run_id,
        `Step "${task.step_name}" failed: ${err.message}`
      );
    }
  } else {
    await taskRepo.markRetrying(taskId, err.message);
  }
}