import { JOB_TYPES } from "../config/jobTypes";
import { enqueueTask } from "../queue/queues";
import * as fileRepo from "../repositories/file.repo";
import * as runRepo from "../repositories/run.repo";
import type { RunRecord } from "../repositories/run.repo";
import * as taskRepo from "../repositories/task.repo";
import type { TaskRecord } from "../repositories/task.repo";
import * as taskLogRepo from "../repositories/taskLog.repo";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

interface CreateRunInput {
  jobType: string;
  fileId?: string;
  input: Record<string, unknown>;
}

function toPublicRun(run: RunRecord) {
  return {
    id: run.id,
    jobType: run.job_type,
    status: run.status,
    progress: run.progress,
    error: run.error,
    inputFileId: run.input_file_id,
    input: run.input,
    createdAt: run.created_at,
    startedAt: run.started_at,
    finishedAt: run.finished_at,
  };
}

function toPublicTask(task: TaskRecord) {
  return {
    id: task.id,
    stepName: task.step_name,
    orderIndex: task.order_index,
    status: task.status,
    attempts: task.attempts,
    maxAttempts: task.max_attempts,
    error: task.error,
    startedAt: task.started_at,
    finishedAt: task.finished_at,
  };
}

export async function createRun(userId: string, body: CreateRunInput) {
  const config = JOB_TYPES[body.jobType];

  if (config.requiresFile && !body.fileId) {
    throw new AppError(400, `Job type "${body.jobType}" requires a fileId`);
  }

  if (body.fileId) {
    const file = await fileRepo.findByIdForUser(body.fileId, userId);
    if (!file) {
      throw new AppError(404, "File not found");
    }
  }

  const { run, firstTaskId, firstStep } = await runRepo.createWithTasks({
    userId,
    jobType: body.jobType,
    fileId: body.fileId ?? null,
    input: body.input,
    steps: config.steps,
    maxAttempts: config.maxAttempts,
  });

  try {
    await enqueueTask(body.jobType, firstTaskId, firstStep);
  } catch (err) {
    logger.error(err, "Failed to enqueue first task");
    await taskRepo.markFailed(firstTaskId, "Could not enqueue task");
    await runRepo.markFailed(run.id, "Could not enqueue task: queue unavailable");
    throw new AppError(503, "Queue is unavailable, please try again later");
  }

  return toPublicRun(run);
}

export async function listRuns(userId: string) {
  const runs = await runRepo.listByUser(userId);
  return runs.map(toPublicRun);
}

export async function getRun(userId: string, id: string) {
  const run = await runRepo.findByIdForUser(id, userId);
  if (!run) {
    throw new AppError(404, "Run not found");
  }
  const tasks = await taskRepo.listByRun(run.id);
  return { ...toPublicRun(run), tasks: tasks.map(toPublicTask) };
}

export async function getRunLogs(userId: string, id: string) {
  const run = await runRepo.findByIdForUser(id, userId);
  if (!run) {
    throw new AppError(404, "Run not found");
  }
  const logs = await taskLogRepo.listByRun(run.id);
  return logs.map((l) => ({
    id: l.id,
    step: l.step_name,
    level: l.level,
    message: l.message,
    createdAt: l.created_at,
  }));
}