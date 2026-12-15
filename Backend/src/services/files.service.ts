import { createHash, randomUUID } from "crypto";
import path from "path";
import * as fileRepo from "../repositories/file.repo";
import type { FileRecord } from "../repositories/file.repo";
import * as storage from "./storage.service";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";

// Never expose user_id or the storage key to API clients
function toPublicFile(file: FileRecord) {
  return {
    id: file.id,
    originalName: file.original_name,
    mimeType: file.mime_type,
    sizeBytes: file.size_bytes,
    checksum: file.checksum,
    createdAt: file.created_at,
  };
}

export async function uploadFile(userId: string, file: Express.Multer.File) {
  const originalName = path.basename(file.originalname);
  const ext = path.extname(originalName).toLowerCase();
  const key = `uploads/${userId}/${randomUUID()}${ext}`;
  const checksum = createHash("sha256").update(file.buffer).digest("hex");

  await storage.putObject(key, file.buffer, file.mimetype);

  try {
    const record = await fileRepo.create({
      userId,
      originalName,
      storagePath: key,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      checksum,
    });
    return toPublicFile(record);
  } catch (err) {
    // Don't leave an orphan object in the bucket if the DB insert failed
    await storage.deleteObject(key).catch((cleanupErr) => {
      logger.error(cleanupErr, "Failed to clean up object after DB error");
    });
    throw err;
  }
}

export async function listFiles(userId: string) {
  const files = await fileRepo.listByUser(userId);
  return files.map(toPublicFile);
}

export async function getFile(userId: string, id: string) {
  const file = await fileRepo.findByIdForUser(id, userId);
  if (!file) {
    throw new AppError(404, "File not found");
  }
  return toPublicFile(file);
}

export async function getDownloadLink(userId: string, id: string) {
  const file = await fileRepo.findByIdForUser(id, userId);
  if (!file) {
    throw new AppError(404, "File not found");
  }
  const expiresInSeconds = 300;
  const url = await storage.getDownloadUrl(
    file.storage_path,
    file.original_name,
    expiresInSeconds
  );
  return { url, expiresInSeconds };
}

export async function deleteFile(userId: string, id: string) {
  const deleted = await fileRepo.deleteByIdForUser(id, userId);
  if (!deleted) {
    throw new AppError(404, "File not found");
  }
  await storage.deleteObject(deleted.storage_path).catch((err) => {
    logger.error(err, "Failed to delete object from storage");
  });
}