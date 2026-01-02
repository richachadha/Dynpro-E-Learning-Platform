import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export type ModuleWithLessons = {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  position: number;
  lessons: Array<{
    id: string;
    title: string;
    position: number;
    lesson_type: "TEXT" | "MARKDOWN" | "VIDEO";
  }>;
};

export class ModuleRepository {
  async getModuleById(moduleId: string, client?: PoolClient): Promise<{ id: string; course_id: string } | null> {
    const c = client ?? pool;
    const res = await c.query<{ id: string; course_id: string }>(
      `SELECT id, course_id FROM lp_modules WHERE id = $1 LIMIT 1`,
      [moduleId]
    );
    return res.rows[0] ?? null;
  }

  async createModule(
    input: { courseId: string; title: string; description?: string; position: number },
    client?: PoolClient
  ): Promise<{ id: string }> {
    const c = client ?? pool;
    const res = await c.query<{ id: string }>(
      `
      INSERT INTO lp_modules (course_id, title, description, position)
      VALUES ($1, $2, $3, $4)
      RETURNING id
      `,
      [input.courseId, input.title, input.description ?? null, input.position]
    );
    return res.rows[0];
  }

  async listModulesWithLessons(courseId: string, client?: PoolClient): Promise<ModuleWithLessons[]> {
    const c = client ?? pool;
    const res = await c.query<ModuleWithLessons>(
      `
      SELECT
        m.id,
        m.course_id,
        m.title,
        m.description,
        m.position,
        COALESCE(
          JSONB_AGG(
            JSONB_BUILD_OBJECT(
              'id', l.id,
              'title', l.title,
              'position', l.position,
              'lesson_type', l.lesson_type
            )
            ORDER BY l.position
          ) FILTER (WHERE l.id IS NOT NULL),
          '[]'::jsonb
        ) AS lessons
      FROM lp_modules m
      LEFT JOIN lp_lessons l ON l.module_id = m.id
      WHERE m.course_id = $1
      GROUP BY m.id
      ORDER BY m.position
      `,
      [courseId]
    );
    return res.rows;
  }
}

