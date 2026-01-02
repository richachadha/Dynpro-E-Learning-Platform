import type { Request, Response } from "express";
import { AppError } from "../errors/app-error";
import { ModuleService } from "../services/module.service";

export class ModuleController {
  constructor(private readonly modules = new ModuleService()) {}

  createLesson = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    const lesson = await this.modules.createLesson(req.auth, { moduleId: req.params.moduleId, ...req.body });
    return res.status(201).json({ lesson });
  };
}

