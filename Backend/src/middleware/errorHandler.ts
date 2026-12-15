import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { env } from "../config/env";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    res
      .status(err.statusCode)
      .json({ error: { message: err.message, details: err.details } });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        error: { message: `File is too large (max ${env.MAX_UPLOAD_MB} MB)` },
      });
      return;
    }
    res.status(400).json({ error: { message: err.message } });
    return;
  }

  // Malformed JSON body
  if ((err as { type?: string }).type === "entity.parse.failed") {
    res.status(400).json({ error: { message: "Invalid JSON body" } });
    return;
  }

  logger.error(err);
  res.status(500).json({ error: { message: "Internal server error" } });
}