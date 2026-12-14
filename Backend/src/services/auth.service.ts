import { hash, compare } from "bcryptjs";
import { sign, type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import * as userRepo from "../repositories/user.repo";
import { AppError } from "../utils/errors";

const SALT_ROUNDS = 10;

function signToken(userId: string): string {
  return sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export async function register(email: string, password: string) {
  const passwordHash = await hash(password, SALT_ROUNDS);

  try {
    const user = await userRepo.create(email, passwordHash);
    return { user, token: signToken(user.id) };
  } catch (err) {
    // 23505 = Postgres unique violation (email already exists)
    if ((err as { code?: string }).code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw err;
  }
}

export async function login(email: string, password: string) {
  const user = await userRepo.findByEmail(email);
  const valid = user ? await compare(password, user.password_hash) : false;

  if (!user || !valid) {
    throw new AppError(401, "Invalid email or password");
  }

  return {
    user: { id: user.id, email: user.email, created_at: user.created_at },
    token: signToken(user.id),
  };
}

export async function getProfile(userId: string) {
  const user = await userRepo.findById(userId);
  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
}