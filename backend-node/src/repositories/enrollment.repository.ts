import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export type Enrollment = {
  id: string;
  user_id: string;
  course_id: string;
  enrolled_at: string;
  unenrolled_at: string | null;
  completed_at: string | null;
};

export class EnrollmentRepository {
  async enroll(input: { userId: string; courseId: string }, client?: PoolClient): Promise<Enrollment> {
    const c = client ?? pool;
    const res = await c.query<Enrollment>(
      `
      INSERT INTO lp_user_course_enrollments (user_id, course_id, enrolled_at, unenrolled_at)
      VALUES ($1, $2, NOW(), NULL)
      ON CONFLICT (user_id, course_id) DO UPDATE SET
        unenrolled_at = NULL,
        enrolled_at = COALESCE(lp_user_course_enrollments.enrolled_at, NOW())
      RETURNING id, user_id, course_id, enrolled_at, unenrolled_at, completed_at
      `,
      [input.userId, input.courseId]
    );
    return res.rows[0];
  }

  async unenroll(input: { userId: string; courseId: string }, client?: PoolClient): Promise<Enrollment | null> {
    const c = client ?? pool;
    const res = await c.query<Enrollment>(
      `
      UPDATE lp_user_course_enrollments
      SET unenrolled_at = NOW()
      WHERE user_id = $1 AND course_id = $2
      RETURNING id, user_id, course_id, enrolled_at, unenrolled_at, completed_at
      `,
      [input.userId, input.courseId]
    );
    return res.rows[0] ?? null;
  }

  async isEnrolled(input: { userId: string; courseId: string }, client?: PoolClient): Promise<boolean> {
    const c = client ?? pool;
    const res = await c.query<{ exists: boolean }>(
      `
      SELECT EXISTS(
        SELECT 1
        FROM lp_user_course_enrollments e
        WHERE e.user_id = $1 AND e.course_id = $2 AND e.unenrolled_at IS NULL
      ) AS exists
      `,
      [input.userId, input.courseId]
    );
    return res.rows[0]?.exists ?? false;
  }

  async listMyEnrollments(userId: string, client?: PoolClient): Promise<Array<Enrollment & { course_title: string }>> {
    const c = client ?? pool;
    const res = await c.query<Enrollment & { course_title: string }>(
      `
      SELECT
        e.id,
        e.user_id,
        e.course_id,
        e.enrolled_at,
        e.unenrolled_at,
        e.completed_at,
        c.title AS course_title
      FROM lp_user_course_enrollments e
      JOIN lp_courses c ON c.id = e.course_id
      WHERE e.user_id = $1 AND e.unenrolled_at IS NULL
      ORDER BY e.enrolled_at DESC
      `,
      [userId]
    );
    return res.rows;
  }
}

