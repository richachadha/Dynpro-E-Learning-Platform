import type { PoolClient } from "pg";
import { pool } from "../db/pool";
import { inTransaction } from "../db/query";

export type CourseDifficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type CourseListItem = {
  id: string;
  title: string;
  description: string;
  difficulty: CourseDifficulty;
  status: CourseStatus;
  published_at: string | null;
  created_at: string;
  tags: string[];
};

export type CourseDetail = CourseListItem & {
  created_by_user_id: string;
};

export class CourseRepository {
  async createCourse(input: {
    createdByUserId: string;
    title: string;
    description: string;
    difficulty: CourseDifficulty;
    tags: string[];
  }): Promise<CourseDetail> {
    const client = await pool.connect();
    try {
      return await inTransaction(client, async () => {
        const courseRes = await client.query<CourseDetail>(
          `
          INSERT INTO lp_courses (created_by_user_id, title, description, difficulty, status)
          VALUES ($1, $2, $3, $4, 'DRAFT')
          RETURNING
            id, created_by_user_id, title, description, difficulty, status, published_at, created_at,
            '[]'::jsonb AS tags
          `,
          [input.createdByUserId, input.title, input.description, input.difficulty]
        );
        const course = courseRes.rows[0];

        const tagNames = Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean)));
        if (tagNames.length) {
          // Upsert tags
          const tagIds: string[] = [];
          for (const name of tagNames) {
            const tagRes = await client.query<{ id: string }>(
              `
              INSERT INTO lp_tags (name) VALUES ($1)
              ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
              RETURNING id
              `,
              [name]
            );
            tagIds.push(tagRes.rows[0].id);
          }

          // Link tags
          for (const tagId of tagIds) {
            await client.query(
              `
              INSERT INTO lp_course_tags (course_id, tag_id)
              VALUES ($1, $2)
              ON CONFLICT DO NOTHING
              `,
              [course.id, tagId]
            );
          }
        }

        const detail = await this.getCourseById(course.id, client);
        if (!detail) throw new Error("Course created but not found");
        return detail;
      });
    } finally {
      client.release();
    }
  }

  async listCourses(
    input: { page: number; pageSize: number; status?: CourseStatus; q?: string },
    client?: PoolClient
  ): Promise<{ items: CourseListItem[]; total: number }> {
    const c = client ?? pool;
    const offset = (input.page - 1) * input.pageSize;

    const where: string[] = [];
    const params: unknown[] = [];

    if (input.status) {
      params.push(input.status);
      where.push(`c.status = $${params.length}`);
    }
    if (input.q) {
      params.push(`%${input.q}%`);
      where.push(`c.title ILIKE $${params.length}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const totalRes = await c.query<{ count: string }>(
      `
      SELECT COUNT(*)::text AS count
      FROM lp_courses c
      ${whereSql}
      `,
      params
    );
    const total = Number(totalRes.rows[0]?.count ?? 0);

    params.push(input.pageSize);
    params.push(offset);

    const listRes = await c.query<CourseListItem>(
      `
      SELECT
        c.id,
        c.title,
        c.description,
        c.difficulty,
        c.status,
        c.published_at,
        c.created_at,
        COALESCE(
          ARRAY_AGG(t.name ORDER BY t.name) FILTER (WHERE t.id IS NOT NULL),
          '{}'::text[]
        ) AS tags
      FROM lp_courses c
      LEFT JOIN lp_course_tags ct ON ct.course_id = c.id
      LEFT JOIN lp_tags t ON t.id = ct.tag_id
      ${whereSql}
      GROUP BY c.id
      ORDER BY c.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
      `,
      params
    );

    return { items: listRes.rows, total };
  }

  async getCourseById(courseId: string, client?: PoolClient): Promise<CourseDetail | null> {
    const c = client ?? pool;
    const res = await c.query<CourseDetail>(
      `
      SELECT
        c.id,
        c.created_by_user_id,
        c.title,
        c.description,
        c.difficulty,
        c.status,
        c.published_at,
        c.created_at,
        COALESCE(
          ARRAY_AGG(t.name ORDER BY t.name) FILTER (WHERE t.id IS NOT NULL),
          '{}'::text[]
        ) AS tags
      FROM lp_courses c
      LEFT JOIN lp_course_tags ct ON ct.course_id = c.id
      LEFT JOIN lp_tags t ON t.id = ct.tag_id
      WHERE c.id = $1
      GROUP BY c.id
      LIMIT 1
      `,
      [courseId]
    );
    return res.rows[0] ?? null;
  }

  async publishCourse(courseId: string, client?: PoolClient): Promise<CourseDetail> {
    const c = client ?? pool;
    await c.query(
      `
      UPDATE lp_courses
      SET status = 'PUBLISHED', published_at = COALESCE(published_at, NOW())
      WHERE id = $1
      `,
      [courseId]
    );
    const updated = await this.getCourseById(courseId, client);
    if (!updated) throw new Error("Course not found after publish");
    return updated;
  }

  async updateCourse(input: {
    courseId: string;
    title: string;
    description: string;
    difficulty: CourseDifficulty;
    tags: string[];
  }): Promise<CourseDetail> {
    const client = await pool.connect();
    try {
      return await inTransaction(client, async () => {
        await client.query(
          `
          UPDATE lp_courses
          SET title = $2, description = $3, difficulty = $4
          WHERE id = $1
          `,
          [input.courseId, input.title, input.description, input.difficulty]
        );

        await client.query(`DELETE FROM lp_course_tags WHERE course_id = $1`, [input.courseId]);

        const tagNames = Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean)));
        for (const name of tagNames) {
          const tagRes = await client.query<{ id: string }>(
            `
            INSERT INTO lp_tags (name) VALUES ($1)
            ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id
            `,
            [name]
          );
          await client.query(
            `
            INSERT INTO lp_course_tags (course_id, tag_id)
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING
            `,
            [input.courseId, tagRes.rows[0].id]
          );
        }

        const updated = await this.getCourseById(input.courseId, client);
        if (!updated) throw new Error("Course not found after update");
        return updated;
      });
    } finally {
      client.release();
    }
  }
}

