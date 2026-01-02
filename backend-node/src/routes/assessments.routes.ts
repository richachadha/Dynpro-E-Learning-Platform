import { Router } from "express";
import { z } from "zod";
import { AssessmentController } from "../controllers/assessment.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody, validateParams } from "../middleware/validate";

export const assessmentRoutes = Router();
const controller = new AssessmentController();

const assessmentIdParams = z.object({
  assessmentId: z.string().uuid()
});

assessmentRoutes.get("/:assessmentId", validateParams(assessmentIdParams), controller.getAssessment);

const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        question_id: z.string().uuid(),
        answer_text: z.string().max(10_000).optional(),
        answer_boolean: z.boolean().optional(),
        answer_option_index: z.number().int().min(0).optional()
      })
    )
    .default([])
});

assessmentRoutes.post(
  "/:assessmentId/attempt",
  requireAuth,
  validateParams(assessmentIdParams),
  validateBody(submitAttemptSchema),
  controller.submitAttempt
);

