import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { EnrollmentController } from "../controllers/enrollment.controller";

export const enrollmentRoutes = Router();
const controller = new EnrollmentController();

enrollmentRoutes.get("/me", requireAuth, controller.myEnrollments);

