import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export class AnalyticsRepository {
  async overview(client?: PoolClient) {
    const c = client ?? pool;

    const usersRes = await c.query<{
      total: string;
      learners: string;
      instructors: string;
      admins: string;
    }>(
      `
      SELECT
        COUNT(*)::text AS total,
        SUM(CASE WHEN r.name = 'LEARNER' THEN 1 ELSE 0 END)::text AS learners,
        SUM(CASE WHEN r.name = 'INSTRUCTOR' THEN 1 ELSE 0 END)::text AS instructors,
        SUM(CASE WHEN r.name = 'ADMIN' THEN 1 ELSE 0 END)::text AS admins
      FROM lp_users u
      JOIN lp_roles r ON r.id = u.role_id
      WHERE u.is_active = TRUE
      `
    );

    const coursesRes = await c.query<{ published: string; total: string }>(
      `
      SELECT
        COUNT(*)::text AS total,
        SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END)::text AS published
      FROM lp_courses
      `
    );

    const enrollRes = await c.query<{ active: string }>(
      `
      SELECT COUNT(*)::text AS active
      FROM lp_user_course_enrollments
      WHERE unenrolled_at IS NULL
      `
    );

    const attemptRes = await c.query<{ attempts: string; avg_score: string | null }>(
      `
      SELECT
        COUNT(*)::text AS attempts,
        AVG(score_percentage)::text AS avg_score
      FROM lp_assessment_attempts
      WHERE submitted_at IS NOT NULL
      `
    );

    return {
      users: {
        total: Number(usersRes.rows[0]?.total ?? 0),
        learners: Number(usersRes.rows[0]?.learners ?? 0),
        instructors: Number(usersRes.rows[0]?.instructors ?? 0),
        admins: Number(usersRes.rows[0]?.admins ?? 0)
      },
      courses: {
        total: Number(coursesRes.rows[0]?.total ?? 0),
        published: Number(coursesRes.rows[0]?.published ?? 0)
      },
      enrollments: {
        active: Number(enrollRes.rows[0]?.active ?? 0)
      },
      assessments: {
        attempts: Number(attemptRes.rows[0]?.attempts ?? 0),
        avg_score_percentage: attemptRes.rows[0]?.avg_score ? Number(attemptRes.rows[0].avg_score) : null
      }
    };
  }
}

