import { z } from "zod";
import { isJobType } from "../config/jobTypes";
import { AppError } from "../utils/errors";

export const createRunSchema = z.object({
  jobType: z.string().refine(isJobType, "Unknown job type"),
  fileId: z.string().uuid().optional(),
  input: z.record(z.string(), z.unknown()).default({}),
});

const uuidSchema = z.string().uuid();

export function parseRunId(value: unknown): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, "Invalid run id");
  }
  return result.data;
}