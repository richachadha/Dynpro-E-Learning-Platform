import type { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { AppError } from "../errors/app-error";

export class AuthController {
  constructor(private readonly auth = new AuthService()) {}

  register = async (req: Request, res: Response) => {
    const { user, accessToken } = await this.auth.register(req.body);
    return res.status(201).json({ user, access_token: accessToken });
  };

  login = async (req: Request, res: Response) => {
    const { user, accessToken } = await this.auth.login(req.body);
    return res.status(200).json({ user, access_token: accessToken });
  };

  me = async (req: Request, res: Response) => {
    if (!req.auth) throw new AppError({ message: "Unauthorized", statusCode: 401, code: "UNAUTHORIZED" });
    return res.json({ user: req.auth });
  };
}

