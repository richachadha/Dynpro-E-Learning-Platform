import type { Request, Response } from "express";
import { AnalyticsRepository } from "../repositories/analytics.repository";

export class AdminController {
  constructor(private readonly analytics = new AnalyticsRepository()) {}

  overview = async (_req: Request, res: Response) => {
    const data = await this.analytics.overview();
    return res.json(data);
  };
}

