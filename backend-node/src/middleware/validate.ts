import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { AppError } from "../errors/app-error";

type ZodSchema<T> = z.ZodType<T>;

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError({
          message: "Invalid request body",
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: parsed.error.flatten()
        })
      );
    }
    req.body = parsed.data as any;
    return next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new AppError({
          message: "Invalid query parameters",
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: parsed.error.flatten()
        })
      );
    }
    req.query = parsed.data as any;
    return next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      return next(
        new AppError({
          message: "Invalid route parameters",
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: parsed.error.flatten()
        })
      );
    }
    req.params = parsed.data as any;
    return next();
  };
}

