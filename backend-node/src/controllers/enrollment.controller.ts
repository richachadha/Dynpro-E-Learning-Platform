import type { Request, Response } from "express";
import { AppError } from "../errors/app-error";
import { EnrollmentRepository } from "../repositories/enrollment.repository";

export class EnrollmentController {
  constructor(private readonly enrollments = new EnrollmentRepository()) {}

  myEnrollments = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const items = await this.enrollments.listMyEnrollments(req.auth.id);
    return res.json({ items });
  };
}

