import type { Request, Response } from "express";
import { AppError } from "../errors/app-error";
import { AssessmentRepository } from "../repositories/assessment.repository";
import { AssessmentService } from "../services/assessment.service";

export class AssessmentController {
  constructor(
    private readonly repo = new AssessmentRepository(),
    private readonly service = new AssessmentService()
  ) {}

  getAssessment = async (req: Request, res: Response) => {
    const assessment = await this.repo.getAssessmentForAttempt(req.params.assessmentId);
    if (!assessment) throw new AppError({ message: "Assessment not found", statusCode: 404, code: "NOT_FOUND" });

    // Never return answer keys to clients.
    const safe = {
      id: assessment.id,
      module_id: assessment.module_id,
      lesson_id: assessment.lesson_id,
      pass_percentage: assessment.pass_percentage,
      attempts_allowed: assessment.attempts_allowed,
      is_published: assessment.is_published,
      questions: assessment.questions.map((q) => ({
        id: q.id,
        question_type: q.question_type,
        prompt: q.prompt,
        options: q.options,
        points: q.points,
        position: q.position
      }))
    };

    return res.json({ assessment: safe });
  };

  submitAttempt = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const result = await this.service.submitAttempt({
      userId: req.auth.id,
      assessmentId: req.params.assessmentId,
      answers: req.body.answers
    });
    return res.status(201).json(result);
  };
}

