import type { Request, Response, NextFunction } from "express";
import * as runsService from "../services/runs.service";
import { parseRunId } from "../validators/run.schema";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const run = await runsService.createRun(req.user!.id, req.body);
    res.status(202).json({ run });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const runs = await runsService.listRuns(req.user!.id);
    res.json({ runs });
  } catch (err) {
    next(err);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const run = await runsService.getRun(req.user!.id, parseRunId(req.params.id));
    res.json({ run });
  } catch (err) {
    next(err);
  }
}

export async function logs(req: Request, res: Response, next: NextFunction) {
  try {
    const entries = await runsService.getRunLogs(
      req.user!.id,
      parseRunId(req.params.id)
    );
    res.json({ logs: entries });
  } catch (err) {
    next(err);
  }
}