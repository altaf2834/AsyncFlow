import { pool } from "../db/pool";

export interface FileRecord {
  id: string;
  user_id: string;
  original_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  checksum: string | null;
  created_at: Date;
}

// size_bytes is BIGINT, which pg returns as a string, so cast it to int
const COLUMNS =
  "id, user_id, original_name, storage_path, mime_type, size_bytes::int AS size_bytes, checksum, created_at";

export async function create(input: {
  userId: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
}): Promise<FileRecord> {
  const { rows } = await pool.query<FileRecord>(
    `INSERT INTO files (user_id, original_name, storage_path, mime_type, size_bytes, checksum)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [
      input.userId,
      input.originalName,
      input.storagePath,
      input.mimeType,
      input.sizeBytes,
      input.checksum,
    ]
  );
  return rows[0];
}

export async function listByUser(userId: string): Promise<FileRecord[]> {
  const { rows } = await pool.query<FileRecord>(
    `SELECT ${COLUMNS} FROM files WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [userId]
  );
  return rows;
}

export async function findByIdForUser(
  id: string,
  userId: string
): Promise<FileRecord | null> {
  const { rows } = await pool.query<FileRecord>(
    `SELECT ${COLUMNS} FROM files WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return rows[0] ?? null;
}

export async function deleteByIdForUser(
  id: string,
  userId: string
): Promise<FileRecord | null> {
  const { rows } = await pool.query<FileRecord>(
    `DELETE FROM files WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
    [id, userId]
  );
  return rows[0] ?? null;
}