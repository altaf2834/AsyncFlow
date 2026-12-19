import { Worker } from "bullmq";
import { JOB_TYPES } from "../config/jobTypes";
import { pool } from "../db/pool";
import { workerConnection } from "../queue/connection";
import { queueNameFor } from "../queue/queues";
import type { TaskJobData } from "../queue/queues";
import { logger } from "../utils/logger";
import { handleFailure, processTask } from "./processor";

// One BullMQ worker per job type, each with its own concurrency setting
const workers = Object.entries(JOB_TYPES).map(([jobType, config]) => {
  const worker = new Worker<TaskJobData>(queueNameFor(jobType), processTask, {
    connection: workerConnection,
    concurrency: config.concurrency,
  });

  worker.on("failed", (job, err) => {
    handleFailure(job, err).catch((e) =>
      logger.error(e, "Failed to record task failure")
    );
  });

  worker.on("error", (err) => {
    logger.error(err, "Worker error");
  });

  logger.info(`Worker ready for "${jobType}" (concurrency ${config.concurrency})`);
  return worker;
});

// Graceful shutdown: finish running jobs, then exit
async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down workers...`);
  await Promise.all(workers.map((w) => w.close()));
  await pool.end();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));