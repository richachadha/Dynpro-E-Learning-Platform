import type { PoolClient } from "pg";
import { pool } from "../db/pool";
import type { AuthUser, UserRole } from "../types/auth";

export type DbUser = {
  id: string;
  role_id: string;
  role: UserRole;
  email: string;
  username: string;
  password_hash: string;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
};

export class UserRepository {
  async findByEmail(email: string, client?: PoolClient): Promise<DbUser | null> {
    const c = client ?? pool;
    const res = await c.query<DbUser>(
      `
      SELECT
        u.id,
        u.role_id,
        r.name AS role,
        u.email,
        u.username,
        u.password_hash,
        u.first_name,
        u.last_name,
        u.is_active
      FROM lp_users u
      JOIN lp_roles r ON r.id = u.role_id
      WHERE u.email = $1
      LIMIT 1
      `,
      [email]
    );
    return res.rows[0] ?? null;
  }

  async findById(userId: string, client?: PoolClient): Promise<AuthUser | null> {
    const c = client ?? pool;
    const res = await c.query<AuthUser>(
      `
      SELECT
        u.id,
        r.name AS role,
        u.email,
        u.username
      FROM lp_users u
      JOIN lp_roles r ON r.id = u.role_id
      WHERE u.id = $1
      LIMIT 1
      `,
      [userId]
    );
    return res.rows[0] ?? null;
  }

  async getRoleId(role: UserRole, client?: PoolClient): Promise<string> {
    const c = client ?? pool;
    const res = await c.query<{ id: string }>(`SELECT id FROM lp_roles WHERE name = $1 LIMIT 1`, [role]);
    if (!res.rows[0]) throw new Error(`Role not found: ${role}`);
    return res.rows[0].id;
  }

  async createUser(
    input: {
      role: UserRole;
      email: string;
      username: string;
      passwordHash: string;
      firstName?: string;
      lastName?: string;
    },
    client?: PoolClient
  ): Promise<AuthUser> {
    const c = client ?? pool;
    const roleId = await this.getRoleId(input.role, client);
    const res = await c.query<AuthUser>(
      `
      INSERT INTO lp_users (role_id, email, username, password_hash, first_name, last_name)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id,
        (SELECT name FROM lp_roles WHERE id = $1) AS role,
        email,
        username
      `,
      [
        roleId,
        input.email,
        input.username,
        input.passwordHash,
        input.firstName ?? null,
        input.lastName ?? null
      ]
    );
    return res.rows[0];
  }
}

