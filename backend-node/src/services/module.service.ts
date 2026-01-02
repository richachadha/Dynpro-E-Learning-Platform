import { AppError } from "../errors/app-error";
import { CourseRepository } from "../repositories/course.repository";
import { LessonRepository } from "../repositories/lesson.repository";
import { ModuleRepository } from "../repositories/module.repository";
import type { AuthUser } from "../types/auth";

export class ModuleService {
  constructor(
    private readonly modules = new ModuleRepository(),
    private readonly lessons = new LessonRepository(),
    private readonly courses = new CourseRepository()
  ) {}

  async createLesson(
    actor: AuthUser,
    input: {
      moduleId: string;
      title: string;
      position: number;
      lessonType: "TEXT" | "MARKDOWN" | "VIDEO";
      contentText?: string;
      contentMarkdown?: string;
      videoUrl?: string;
      estimatedDurationSeconds?: number;
    }
  ) {
    const mod = await this.modules.getModuleById(input.moduleId);
    if (!mod) throw new AppError({ message: "Module not found", statusCode: 404, code: "NOT_FOUND" });

    const course = await this.courses.getCourseById(mod.course_id);
    if (!course) throw new AppError({ message: "Course not found", statusCode: 404, code: "NOT_FOUND" });

    if (actor.role !== "ADMIN" && actor.id !== course.created_by_user_id) {
      throw new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" });
    }

    return this.lessons.createLesson({
      moduleId: input.moduleId,
      title: input.title,
      position: input.position,
      lessonType: input.lessonType,
      contentText: input.contentText,
      contentMarkdown: input.contentMarkdown,
      videoUrl: input.videoUrl,
      estimatedDurationSeconds: input.estimatedDurationSeconds
    });
  }
}

