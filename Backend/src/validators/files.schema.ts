import { z } from "zod";
import { AppError } from "../utils/errors";

const uuidSchema = z.string().uuid();

export function parseFileId(value: unknown): string {
  const result = uuidSchema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, "Invalid file id");
  }
  return result.data;
}