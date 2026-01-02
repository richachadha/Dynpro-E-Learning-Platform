export type UserRole = "LEARNER" | "INSTRUCTOR" | "ADMIN";

export type AuthUser = {
  id: string;
  role: UserRole;
  email: string;
  username: string;
};

