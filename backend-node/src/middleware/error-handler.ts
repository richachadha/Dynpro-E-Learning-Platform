import type { NextFunction, Request, Response } from "express";
import { asAppError } from "../errors/app-error";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const appErr = asAppError(err);
  return res.status(appErr.statusCode).json({
    error: {
      code: appErr.code,
      message: appErr.message,
      details: appErr.details
    }
  });
}

