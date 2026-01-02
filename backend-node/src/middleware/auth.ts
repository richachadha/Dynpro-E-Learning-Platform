import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../auth/jwt";
import { AppError } from "../errors/app-error";
import type { UserRole } from "../types/auth";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(
      new AppError({ message: "Missing Authorization header", statusCode: 401, code: "UNAUTHORIZED" })
    );
  }

  const token = header.slice("Bearer ".length).trim();
  try {
    req.auth = verifyAccessToken(token);
    return next();
  } catch {
    return next(new AppError({ message: "Invalid or expired token", statusCode: 401, code: "UNAUTHORIZED" }));
  }
}

export function requireRole(roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" }));
    }
    if (!roles.includes(req.auth.role)) {
      return next(new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" }));
    }
    return next();
  };
}

