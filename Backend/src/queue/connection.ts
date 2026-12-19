import IORedis from "ioredis";
import { env } from "../config/env";

// Used by the API when adding jobs: fails after a few retries if Redis is down
export const producerConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
};

// Used by workers: BullMQ requires maxRetriesPerRequest to be null
export const workerConnection = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  maxRetriesPerRequest: null,
};

export const redisConnection = new IORedis(workerConnection);