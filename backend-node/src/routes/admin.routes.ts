import { Router } from "express";
import { AdminController } from "../controllers/admin.controller";
import { requireAuth, requireRole } from "../middleware/auth";

export const adminRoutes = Router();
const controller = new AdminController();

adminRoutes.get("/analytics/overview", requireAuth, requireRole(["ADMIN"]), controller.overview);

