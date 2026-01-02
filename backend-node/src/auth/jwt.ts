import * as jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { AuthUser } from "../types/auth";

type JwtPayload = AuthUser;

export function signAccessToken(user: AuthUser): string {
  return jwt.sign(user as object, env.JWT_ACCESS_SECRET, {
    // jsonwebtoken typings use a narrow template type for ms-style strings
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"]
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
}

