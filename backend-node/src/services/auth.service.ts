import { AppError } from "../errors/app-error";
import { hashPassword, verifyPassword } from "../auth/password";
import { signAccessToken } from "../auth/jwt";
import { UserRepository } from "../repositories/user.repository";
import type { AuthUser } from "../types/auth";

export class AuthService {
  constructor(private readonly users = new UserRepository()) {}

  async register(input: {
    email: string;
    username: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<{ user: AuthUser; accessToken: string }> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new AppError({ message: "Email already in use", statusCode: 409, code: "CONFLICT" });
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.users.createUser({
      role: "LEARNER",
      email: input.email,
      username: input.username,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName
    });
    const accessToken = signAccessToken(user);
    return { user, accessToken };
  }

  async login(input: { email: string; password: string }): Promise<{ user: AuthUser; accessToken: string }> {
    const dbUser = await this.users.findByEmail(input.email);
    if (!dbUser || !dbUser.is_active) {
      throw new AppError({ message: "Invalid credentials", statusCode: 401, code: "UNAUTHORIZED" });
    }

    const ok = await verifyPassword(input.password, dbUser.password_hash);
    if (!ok) {
      throw new AppError({ message: "Invalid credentials", statusCode: 401, code: "UNAUTHORIZED" });
    }

    const user: AuthUser = {
      id: dbUser.id,
      role: dbUser.role,
      email: dbUser.email,
      username: dbUser.username
    };
    const accessToken = signAccessToken(user);
    return { user, accessToken };
  }
}

