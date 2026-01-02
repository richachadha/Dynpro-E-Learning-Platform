import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { courseRoutes } from "./courses.routes";
import { enrollmentRoutes } from "./enrollments.routes";
import { lessonRoutes } from "./lessons.routes";
import { assessmentRoutes } from "./assessments.routes";
import { adminRoutes } from "./admin.routes";
import { moduleRoutes } from "./modules.routes";

export const router = Router();

router.use("/auth", authRoutes);
router.use("/courses", courseRoutes);
router.use("/enrollments", enrollmentRoutes);
router.use("/lessons", lessonRoutes);
router.use("/assessments", assessmentRoutes);
router.use("/admin", adminRoutes);
router.use("/modules", moduleRoutes);

