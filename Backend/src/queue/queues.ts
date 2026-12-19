import { Queue } from "bullmq";
import { JOB_TYPES } from "../config/jobTypes";
import { producerConnection } from "./connection";

export interface TaskJobData {
  taskId: string;
}

export function queueNameFor(jobType: string): string {
  return `asyncflow-${jobType}`;
}

const queues = new Map<string, Queue<TaskJobData>>();

function getQueue(jobType: string): Queue<TaskJobData> {
  let queue = queues.get(jobType);
  if (!queue) {
    queue = new Queue<TaskJobData>(queueNameFor(jobType), {
      connection: producerConnection,
      defaultJobOptions: {
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: { age: 3600, count: 1000 },
        removeOnFail: { age: 24 * 3600 },
      },
    });
    queues.set(jobType, queue);
  }
  return queue;
}

export async function enqueueTask(
  jobType: string,
  taskId: string,
  stepName: string
): Promise<void> {
  const config = JOB_TYPES[jobType];
  await getQueue(jobType).add(
    stepName,
    { taskId },
    { jobId: taskId, attempts: config.maxAttempts }
  );
}