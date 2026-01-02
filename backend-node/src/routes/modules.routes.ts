import { Router } from "express";
import { z } from "zod";
import { ModuleController } from "../controllers/module.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody, validateParams } from "../middleware/validate";

export const moduleRoutes = Router();
const controller = new ModuleController();

const moduleIdParams = z.object({
  moduleId: z.string().uuid()
});

const createLessonSchema = z
  .object({
    title: z.string().min(3).max(200),
    position: z.number().int().min(1),
    lessonType: z.enum(["TEXT", "MARKDOWN", "VIDEO"]),
    contentText: z.string().max(50_000).optional(),
    contentMarkdown: z.string().max(100_000).optional(),
    videoUrl: z.string().url().max(2000).optional(),
    estimatedDurationSeconds: z.number().int().min(0).max(60 * 60 * 24).optional()
  })
  .superRefine((val, ctx) => {
    if (val.lessonType === "TEXT" && !val.contentText) {
      ctx.addIssue({ code: "custom", message: "contentText is required for TEXT lessons", path: ["contentText"] });
    }
    if (val.lessonType === "MARKDOWN" && !val.contentMarkdown) {
      ctx.addIssue({
        code: "custom",
        message: "contentMarkdown is required for MARKDOWN lessons",
        path: ["contentMarkdown"]
      });
    }
    if (val.lessonType === "VIDEO" && !val.videoUrl) {
      ctx.addIssue({ code: "custom", message: "videoUrl is required for VIDEO lessons", path: ["videoUrl"] });
    }
  });

moduleRoutes.post(
  "/:moduleId/lessons",
  requireAuth,
  validateParams(moduleIdParams),
  validateBody(createLessonSchema),
  controller.createLesson
);

