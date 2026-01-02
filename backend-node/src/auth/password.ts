import bcrypt from "bcryptjs";

export async function hashPassword(plain: string): Promise<string> {
  // Cost factor tuned for typical internal LMS workloads; benchmark in prod.
  const saltRounds = 10;
  return bcrypt.hash(plain, saltRounds);
}

export async function verifyPassword(plain: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(plain, passwordHash);
}

