import { AppError } from "../errors/app-error";
import { CourseRepository, type CourseDifficulty, type CourseStatus } from "../repositories/course.repository";
import { ModuleRepository } from "../repositories/module.repository";
import { LessonRepository } from "../repositories/lesson.repository";
import { EnrollmentRepository } from "../repositories/enrollment.repository";
import { ProgressRepository } from "../repositories/progress.repository";
import type { AuthUser } from "../types/auth";

export class CourseService {
  constructor(
    private readonly courses = new CourseRepository(),
    private readonly modules = new ModuleRepository(),
    private readonly lessons = new LessonRepository(),
    private readonly enrollments = new EnrollmentRepository(),
    private readonly progress = new ProgressRepository()
  ) {}

  async listCourses(input: { page: number; pageSize: number; status?: CourseStatus; q?: string }) {
    return this.courses.listCourses(input);
  }

  async createCourse(
    actor: AuthUser,
    input: { title: string; description: string; difficulty: CourseDifficulty; tags: string[] }
  ) {
    if (actor.role !== "INSTRUCTOR" && actor.role !== "ADMIN") {
      throw new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" });
    }
    return this.courses.createCourse({
      createdByUserId: actor.id,
      title: input.title,
      description: input.description,
      difficulty: input.difficulty,
      tags: input.tags
    });
  }

  async getCourse(courseId: string) {
    const course = await this.courses.getCourseById(courseId);
    if (!course) throw new AppError({ message: "Course not found", statusCode: 404, code: "NOT_FOUND" });
    return course;
  }

  async publishCourse(actor: AuthUser, courseId: string) {
    const course = await this.getCourse(courseId);
    if (actor.role !== "ADMIN" && actor.id !== course.created_by_user_id) {
      throw new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" });
    }
    return this.courses.publishCourse(courseId);
  }

  async updateCourse(
    actor: AuthUser,
    input: { courseId: string; title: string; description: string; difficulty: CourseDifficulty; tags: string[] }
  ) {
    const course = await this.getCourse(input.courseId);
    if (actor.role !== "ADMIN" && actor.id !== course.created_by_user_id) {
      throw new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" });
    }
    return this.courses.updateCourse({
      courseId: input.courseId,
      title: input.title,
      description: input.description,
      difficulty: input.difficulty,
      tags: input.tags
    });
  }

  async listModules(courseId: string) {
    await this.getCourse(courseId);
    return this.modules.listModulesWithLessons(courseId);
  }

  async createModule(
    actor: AuthUser,
    input: { courseId: string; title: string; description?: string; position: number }
  ) {
    const course = await this.getCourse(input.courseId);
    if (actor.role !== "ADMIN" && actor.id !== course.created_by_user_id) {
      throw new AppError({ message: "Forbidden", statusCode: 403, code: "FORBIDDEN" });
    }
    return this.modules.createModule(input);
  }

  async enroll(actor: AuthUser, courseId: string) {
    if (actor.role !== "LEARNER") {
      throw new AppError({ message: "Only learners can enroll", statusCode: 403, code: "FORBIDDEN" });
    }
    await this.getCourse(courseId);
    return this.enrollments.enroll({ userId: actor.id, courseId });
  }

  async unenroll(actor: AuthUser, courseId: string) {
    if (actor.role !== "LEARNER") {
      throw new AppError({ message: "Only learners can unenroll", statusCode: 403, code: "FORBIDDEN" });
    }
    await this.getCourse(courseId);
    const updated = await this.enrollments.unenroll({ userId: actor.id, courseId });
    if (!updated) throw new AppError({ message: "Not enrolled", statusCode: 404, code: "NOT_FOUND" });
    return updated;
  }

  async resume(actor: AuthUser, courseId: string) {
    await this.getCourse(courseId);
    const enrolled = await this.enrollments.isEnrolled({ userId: actor.id, courseId });
    if (!enrolled) throw new AppError({ message: "You are not enrolled in this course", statusCode: 403, code: "FORBIDDEN" });

    const lessonId = await this.lessons.getResumeLessonId({ userId: actor.id, courseId });
    if (!lessonId) return { lesson_id: null };
    return { lesson_id: lessonId };
  }

  async courseProgress(actor: AuthUser, courseId: string) {
    await this.getCourse(courseId);
    const enrolled = await this.enrollments.isEnrolled({ userId: actor.id, courseId });
    if (!enrolled) throw new AppError({ message: "You are not enrolled in this course", statusCode: 403, code: "FORBIDDEN" });
    const percent = await this.progress.getCourseProgressPercent({ userId: actor.id, courseId });
    return { percent };
  }
}

