import { Router } from "express";
import { z } from "zod";
import { LessonController } from "../controllers/lesson.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody, validateParams } from "../middleware/validate";

export const lessonRoutes = Router();
const controller = new LessonController();

const lessonIdParams = z.object({
  lessonId: z.string().uuid()
});

lessonRoutes.get("/:lessonId", requireAuth, validateParams(lessonIdParams), controller.getLesson);

const progressSchema = z.object({
  time_spent_seconds_delta: z.number().int().min(0).max(60 * 60 * 6), // cap per request
  last_position_seconds: z.number().int().min(0).max(60 * 60 * 24),
  mark_completed: z.boolean().optional().default(false)
});

lessonRoutes.post(
  "/:lessonId/progress",
  requireAuth,
  validateParams(lessonIdParams),
  validateBody(progressSchema),
  controller.upsertProgress
);

