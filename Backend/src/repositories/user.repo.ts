import { pool } from "../db/pool";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export type PublicUser = Pick<UserRow, "id" | "email" | "created_at">;

export async function findByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    "SELECT id, email, password_hash, created_at FROM users WHERE email = $1",
    [email]
  );
  return rows[0] ?? null;
}

export async function findById(id: string): Promise<PublicUser | null> {
  const { rows } = await pool.query<PublicUser>(
    "SELECT id, email, created_at FROM users WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

export async function create(
  email: string,
  passwordHash: string
): Promise<PublicUser> {
  const { rows } = await pool.query<PublicUser>(
    "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at",
    [email, passwordHash]
  );
  return rows[0];
}