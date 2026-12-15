import type { Request, Response, NextFunction } from "express";
import * as filesService from "../services/files.service";
import { parseFileId } from "../validators/files.schema";
import { AppError } from "../utils/errors";

export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(400, "No file uploaded. Send it in the form field named 'file'");
    }
    const file = await filesService.uploadFile(req.user!.id, req.file);
    res.status(201).json({ file });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const files = await filesService.listFiles(req.user!.id);
    res.json({ files });
  } catch (err) {
    next(err);
  }
}

export async function get(req: Request, res: Response, next: NextFunction) {
  try {
    const file = await filesService.getFile(req.user!.id, parseFileId(req.params.id));
    res.json({ file });
  } catch (err) {
    next(err);
  }
}

export async function download(req: Request, res: Response, next: NextFunction) {
  try {
    const link = await filesService.getDownloadLink(
      req.user!.id,
      parseFileId(req.params.id)
    );
    res.json(link);
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await filesService.deleteFile(req.user!.id, parseFileId(req.params.id));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}