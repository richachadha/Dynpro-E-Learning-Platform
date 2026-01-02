import { Router } from "express";
import { z } from "zod";
import { CourseController } from "../controllers/course.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody, validateParams, validateQuery } from "../middleware/validate";

export const courseRoutes = Router();
const controller = new CourseController();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  q: z.string().min(1).max(200).optional()
});

courseRoutes.get("/", validateQuery(listQuerySchema), controller.list);

const createCourseSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(10_000),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  tags: z.array(z.string().min(1).max(40)).default([])
});

courseRoutes.post("/", requireAuth, validateBody(createCourseSchema), controller.create);

const courseIdParams = z.object({
  courseId: z.string().uuid()
});

courseRoutes.get("/:courseId", validateParams(courseIdParams), controller.get);
courseRoutes.put(
  "/:courseId",
  requireAuth,
  validateParams(courseIdParams),
  validateBody(createCourseSchema),
  controller.update
);
courseRoutes.post("/:courseId/publish", requireAuth, validateParams(courseIdParams), controller.publish);
courseRoutes.get("/:courseId/modules", validateParams(courseIdParams), controller.modules);
const createModuleSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(10_000).optional(),
  position: z.number().int().min(1)
});
courseRoutes.post(
  "/:courseId/modules",
  requireAuth,
  validateParams(courseIdParams),
  validateBody(createModuleSchema),
  controller.createModule
);

courseRoutes.post("/:courseId/enroll", requireAuth, validateParams(courseIdParams), controller.enroll);
courseRoutes.delete("/:courseId/enroll", requireAuth, validateParams(courseIdParams), controller.unenroll);

courseRoutes.get("/:courseId/resume", requireAuth, validateParams(courseIdParams), controller.resume);
courseRoutes.get("/:courseId/progress", requireAuth, validateParams(courseIdParams), controller.progress);

