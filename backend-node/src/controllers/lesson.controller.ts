import type { Request, Response } from "express";
import { AppError } from "../errors/app-error";
import { LessonRepository } from "../repositories/lesson.repository";
import { EnrollmentRepository } from "../repositories/enrollment.repository";
import { ProgressRepository } from "../repositories/progress.repository";

export class LessonController {
  constructor(
    private readonly lessons = new LessonRepository(),
    private readonly enrollments = new EnrollmentRepository(),
    private readonly progress = new ProgressRepository()
  ) {}

  getLesson = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const lesson = await this.lessons.getLessonById(req.params.lessonId);
    if (!lesson) throw new AppError({ message: "Lesson not found", statusCode: 404, code: "NOT_FOUND" });

    const enrolled = await this.enrollments.isEnrolled({ userId: req.auth.id, courseId: lesson.course_id });
    if (!enrolled) throw new AppError({ message: "You are not enrolled in this course", statusCode: 403, code: "FORBIDDEN" });

    const assessmentId = await this.lessons.getPublishedAssessmentIdForLesson(lesson.id);
    return res.json({ lesson, assessment_id: assessmentId });
  };

  upsertProgress = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const lesson = await this.lessons.getLessonById(req.params.lessonId);
    if (!lesson) throw new AppError({ message: "Lesson not found", statusCode: 404, code: "NOT_FOUND" });

    const enrolled = await this.enrollments.isEnrolled({ userId: req.auth.id, courseId: lesson.course_id });
    if (!enrolled) throw new AppError({ message: "You are not enrolled in this course", statusCode: 403, code: "FORBIDDEN" });

    const p = await this.progress.upsertLessonProgress({
      userId: req.auth.id,
      lessonId: lesson.id,
      timeSpentSecondsDelta: req.body.time_spent_seconds_delta,
      lastPositionSeconds: req.body.last_position_seconds,
      markCompleted: req.body.mark_completed
    });
    return res.json({ progress: p });
  };
}

