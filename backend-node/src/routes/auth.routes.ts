import { Router } from "express";
import { z } from "zod";
import { AuthController } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

export const authRoutes = Router();
const controller = new AuthController();

const registerSchema = z.object({
  email: z.string().email().max(320),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_.-]+$/),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

authRoutes.post("/register", validateBody(registerSchema), controller.register);
authRoutes.post("/login", validateBody(loginSchema), controller.login);
authRoutes.get("/me", requireAuth, controller.me);

