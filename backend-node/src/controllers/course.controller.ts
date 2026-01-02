import type { Request, Response } from "express";
import { AppError } from "../errors/app-error";
import { CourseService } from "../services/course.service";

export class CourseController {
  constructor(private readonly courses = new CourseService()) {}

  list = async (req: Request, res: Response) => {
    const query = { ...(req.query as any) };
    if (!req.auth) {
      query.status = "PUBLISHED";
    }
    const result = await this.courses.listCourses(query);
    return res.json({
      items: result.items,
      meta: {
        page: req.query.page,
        page_size: req.query.pageSize,
        total: result.total
      }
    });
  };

  create = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const course = await this.courses.createCourse(req.auth, req.body);
    return res.status(201).json({ course });
  };

  get = async (req: Request, res: Response) => {
    const course = await this.courses.getCourse(req.params.courseId);
    // If unauthenticated, only show published courses
    if (!req.auth && course.status !== "PUBLISHED") {
      throw new AppError({ message: "Course not found", statusCode: 404, code: "NOT_FOUND" });
    }
    return res.json({ course });
  };

  publish = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const course = await this.courses.publishCourse(req.auth, req.params.courseId);
    return res.json({ course });
  };

  update = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const course = await this.courses.updateCourse(req.auth, { courseId: req.params.courseId, ...req.body });
    return res.json({ course });
  };

  modules = async (req: Request, res: Response) => {
    const modules = await this.courses.listModules(req.params.courseId);
    return res.json({ modules });
  };

  createModule = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const module = await this.courses.createModule(req.auth, { courseId: req.params.courseId, ...req.body });
    return res.status(201).json({ module });
  };

  enroll = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const enrollment = await this.courses.enroll(req.auth, req.params.courseId);
    return res.status(201).json({ enrollment });
  };

  unenroll = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const enrollment = await this.courses.unenroll(req.auth, req.params.courseId);
    return res.json({ enrollment });
  };

  resume = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const r = await this.courses.resume(req.auth, req.params.courseId);
    return res.json(r);
  };

  progress = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const r = await this.courses.courseProgress(req.auth, req.params.courseId);
    return res.json(r);
  };
}

