import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export type LessonDetail = {
  id: string;
  module_id: string;
  module_position: number;
  course_id: string;
  title: string;
  position: number;
  lesson_type: "TEXT" | "MARKDOWN" | "VIDEO";
  content_text: string | null;
  content_markdown: string | null;
  video_url: string | null;
  estimated_duration_seconds: number | null;
};

export class LessonRepository {
  async createLesson(
    input: {
      moduleId: string;
      title: string;
      position: number;
      lessonType: "TEXT" | "MARKDOWN" | "VIDEO";
      contentText?: string;
      contentMarkdown?: string;
      videoUrl?: string;
      estimatedDurationSeconds?: number;
    },
    client?: PoolClient
  ): Promise<{ id: string }> {
    const c = client ?? pool;
    const res = await c.query<{ id: string }>(
      `
      INSERT INTO lp_lessons (
        module_id, title, position, lesson_type,
        content_text, content_markdown, video_url, estimated_duration_seconds
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
      `,
      [
        input.moduleId,
        input.title,
        input.position,
        input.lessonType,
        input.contentText ?? null,
        input.contentMarkdown ?? null,
        input.videoUrl ?? null,
        input.estimatedDurationSeconds ?? null
      ]
    );
    return res.rows[0];
  }

  async getLessonById(lessonId: string, client?: PoolClient): Promise<LessonDetail | null> {
    const c = client ?? pool;
    const res = await c.query<LessonDetail>(
      `
      SELECT
        l.id,
        l.module_id,
        m.position AS module_position,
        m.course_id,
        l.title,
        l.position,
        l.lesson_type,
        l.content_text,
        l.content_markdown,
        l.video_url,
        l.estimated_duration_seconds
      FROM lp_lessons l
      JOIN lp_modules m ON m.id = l.module_id
      WHERE l.id = $1
      LIMIT 1
      `,
      [lessonId]
    );
    return res.rows[0] ?? null;
  }

  async getPublishedAssessmentIdForLesson(lessonId: string, client?: PoolClient): Promise<string | null> {
    const c = client ?? pool;
    const res = await c.query<{ id: string }>(
      `
      SELECT id
      FROM lp_assessments
      WHERE lesson_id = $1 AND is_published = TRUE
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [lessonId]
    );
    return res.rows[0]?.id ?? null;
  }

  async getResumeLessonId(input: { userId: string; courseId: string }, client?: PoolClient): Promise<string | null> {
    const c = client ?? pool;

    // Prefer an "in-progress" lesson (started but not completed), otherwise the next incomplete lesson.
    const res = await c.query<{ lesson_id: string }>(
      `
      WITH course_lessons AS (
        SELECT
          l.id AS lesson_id,
          m.position AS module_pos,
          l.position AS lesson_pos
        FROM lp_modules m
        JOIN lp_lessons l ON l.module_id = m.id
        WHERE m.course_id = $1
      ),
      progress AS (
        SELECT
          p.lesson_id,
          p.completed_at,
          p.last_activity_at
        FROM lp_lesson_progress p
        WHERE p.user_id = $2
      ),
      in_progress AS (
        SELECT cl.lesson_id
        FROM course_lessons cl
        JOIN progress p ON p.lesson_id = cl.lesson_id
        WHERE p.completed_at IS NULL
        ORDER BY p.last_activity_at DESC
        LIMIT 1
      ),
      next_incomplete AS (
        SELECT cl.lesson_id
        FROM course_lessons cl
        LEFT JOIN progress p ON p.lesson_id = cl.lesson_id
        WHERE p.lesson_id IS NULL OR p.completed_at IS NULL
        ORDER BY cl.module_pos, cl.lesson_pos
        LIMIT 1
      )
      SELECT lesson_id FROM in_progress
      UNION ALL
      SELECT lesson_id FROM next_incomplete
      LIMIT 1
      `,
      [input.courseId, input.userId]
    );

    return res.rows[0]?.lesson_id ?? null;
  }
}

