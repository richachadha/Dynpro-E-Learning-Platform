import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export type LessonProgress = {
  lesson_id: string;
  user_id: string;
  started_at: string;
  last_activity_at: string;
  completed_at: string | null;
  time_spent_seconds: number;
  last_position_seconds: number;
};

export class ProgressRepository {
  async upsertLessonProgress(
    input: {
      userId: string;
      lessonId: string;
      timeSpentSecondsDelta: number;
      lastPositionSeconds: number;
      markCompleted?: boolean;
    },
    client?: PoolClient
  ): Promise<LessonProgress> {
    const c = client ?? pool;
    const res = await c.query<LessonProgress>(
      `
      INSERT INTO lp_lesson_progress (
        user_id,
        lesson_id,
        started_at,
        last_activity_at,
        completed_at,
        time_spent_seconds,
        last_position_seconds
      )
      VALUES ($1, $2, NOW(), NOW(), $3, $4, $5)
      ON CONFLICT (user_id, lesson_id) DO UPDATE SET
        last_activity_at = NOW(),
        completed_at = CASE
          WHEN lp_lesson_progress.completed_at IS NOT NULL THEN lp_lesson_progress.completed_at
          WHEN EXCLUDED.completed_at IS NOT NULL THEN EXCLUDED.completed_at
          ELSE NULL
        END,
        time_spent_seconds = lp_lesson_progress.time_spent_seconds + EXCLUDED.time_spent_seconds,
        last_position_seconds = GREATEST(lp_lesson_progress.last_position_seconds, EXCLUDED.last_position_seconds)
      RETURNING
        lesson_id,
        user_id,
        started_at,
        last_activity_at,
        completed_at,
        time_spent_seconds,
        last_position_seconds
      `,
      [
        input.userId,
        input.lessonId,
        input.markCompleted ? new Date().toISOString() : null,
        input.timeSpentSecondsDelta,
        input.lastPositionSeconds
      ]
    );
    return res.rows[0];
  }

  async getCourseProgressPercent(input: { userId: string; courseId: string }, client?: PoolClient): Promise<number> {
    const c = client ?? pool;
    const res = await c.query<{ percent: number }>(
      `
      WITH lessons AS (
        SELECT l.id
        FROM lp_modules m
        JOIN lp_lessons l ON l.module_id = m.id
        WHERE m.course_id = $1
      ),
      totals AS (
        SELECT COUNT(*)::int AS total_lessons FROM lessons
      ),
      completed AS (
        SELECT COUNT(*)::int AS completed_lessons
        FROM lessons ls
        JOIN lp_lesson_progress p ON p.lesson_id = ls.id
        WHERE p.user_id = $2 AND p.completed_at IS NOT NULL
      )
      SELECT
        CASE
          WHEN totals.total_lessons = 0 THEN 0
          ELSE ROUND((completed.completed_lessons::numeric / totals.total_lessons::numeric) * 100, 2)::float
        END AS percent
      FROM totals, completed
      `,
      [input.courseId, input.userId]
    );
    return res.rows[0]?.percent ?? 0;
  }
}

