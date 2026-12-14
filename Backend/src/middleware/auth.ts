import type { Request, Response, NextFunction } from "express";
import { verify } from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/errors";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError(401, "Missing or malformed Authorization header"));
  }

  let userId: string;
  try {
    const payload = verify(header.slice(7), env.JWT_SECRET);
    if (typeof payload === "string" || !payload.sub) {
      throw new Error("Invalid token payload");
    }
    userId = payload.sub;
  } catch {
    return next(new AppError(401, "Invalid or expired token"));
  }

  req.user = { id: userId };
  next();
}