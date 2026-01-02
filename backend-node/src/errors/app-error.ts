export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: AppErrorCode;
  public readonly details?: unknown;

  constructor(opts: { message: string; statusCode: number; code: AppErrorCode; details?: unknown }) {
    super(opts.message);
    this.statusCode = opts.statusCode;
    this.code = opts.code;
    this.details = opts.details;
  }
}

export function asAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  return new AppError({
    message: "Internal server error",
    statusCode: 500,
    code: "INTERNAL_ERROR"
  });
}

