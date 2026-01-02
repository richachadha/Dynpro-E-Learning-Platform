import type { PoolClient } from "pg";
import { pool } from "../db/pool";

export type AssessmentQuestion = {
  id: string;
  question_type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER";
  prompt: string;
  options: string[] | null;
  correct_option_index: number | null;
  correct_boolean: boolean | null;
  accepted_answers: string[] | null;
  points: number;
  position: number;
};

export type AssessmentForAttempt = {
  id: string;
  module_id: string;
  lesson_id: string | null;
  pass_percentage: number;
  attempts_allowed: number;
  is_published: boolean;
  questions: AssessmentQuestion[];
  course_id: string;
};

export class AssessmentRepository {
  async getAssessmentForAttempt(assessmentId: string, client?: PoolClient): Promise<AssessmentForAttempt | null> {
    const c = client ?? pool;
    const res = await c.query<{
      id: string;
      module_id: string;
      lesson_id: string | null;
      pass_percentage: number;
      attempts_allowed: number;
      is_published: boolean;
      course_id: string;
      questions: any;
    }>(
      `
      SELECT
        a.id,
        a.module_id,
        a.lesson_id,
        a.pass_percentage,
        a.attempts_allowed,
        a.is_published,
        m.course_id,
        COALESCE(
          JSONB_AGG(
            JSONB_BUILD_OBJECT(
              'id', q.id,
              'question_type', q.question_type,
              'prompt', q.prompt,
              'options', q.options,
              'correct_option_index', q.correct_option_index,
              'correct_boolean', q.correct_boolean,
              'accepted_answers', q.accepted_answers,
              'points', q.points,
              'position', q.position
            )
            ORDER BY q.position
          ) FILTER (WHERE q.id IS NOT NULL),
          '[]'::jsonb
        ) AS questions
      FROM lp_assessments a
      JOIN lp_modules m ON m.id = a.module_id
      LEFT JOIN lp_questions q ON q.assessment_id = a.id
      WHERE a.id = $1
      GROUP BY a.id, m.course_id
      LIMIT 1
      `,
      [assessmentId]
    );

    const row = res.rows[0];
    if (!row) return null;

    return {
      id: row.id,
      module_id: row.module_id,
      lesson_id: row.lesson_id,
      pass_percentage: Number(row.pass_percentage),
      attempts_allowed: Number(row.attempts_allowed),
      is_published: row.is_published,
      course_id: row.course_id,
      questions: (row.questions ?? []) as AssessmentQuestion[]
    };
  }

  async countAttempts(input: { userId: string; assessmentId: string }, client?: PoolClient): Promise<number> {
    const c = client ?? pool;
    const res = await c.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM lp_assessment_attempts WHERE user_id = $1 AND assessment_id = $2`,
      [input.userId, input.assessmentId]
    );
    return Number(res.rows[0]?.count ?? 0);
  }

  async createAttempt(
    input: { userId: string; assessmentId: string },
    client?: PoolClient
  ): Promise<{ id: string; started_at: string }> {
    const c = client ?? pool;
    const res = await c.query<{ id: string; started_at: string }>(
      `
      INSERT INTO lp_assessment_attempts (user_id, assessment_id, started_at)
      VALUES ($1, $2, NOW())
      RETURNING id, started_at
      `,
      [input.userId, input.assessmentId]
    );
    return res.rows[0];
  }

  async finalizeAttempt(
    input: { attemptId: string; scorePercentage: number; passed: boolean },
    client?: PoolClient
  ): Promise<void> {
    const c = client ?? pool;
    await c.query(
      `
      UPDATE lp_assessment_attempts
      SET submitted_at = NOW(), score_percentage = $2, passed = $3
      WHERE id = $1
      `,
      [input.attemptId, input.scorePercentage, input.passed]
    );
  }

  async insertAttemptAnswer(
    input: {
      attemptId: string;
      questionId: string;
      answerText?: string | null;
      answerBoolean?: boolean | null;
      answerOptionIndex?: number | null;
      isCorrect: boolean;
      awardedPoints: number;
    },
    client?: PoolClient
  ): Promise<void> {
    const c = client ?? pool;
    await c.query(
      `
      INSERT INTO lp_assessment_attempt_answers (
        attempt_id, question_id,
        answer_text, answer_boolean, answer_option_index,
        is_correct, awarded_points
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      `,
      [
        input.attemptId,
        input.questionId,
        input.answerText ?? null,
        input.answerBoolean ?? null,
        input.answerOptionIndex ?? null,
        input.isCorrect,
        input.awardedPoints
      ]
    );
  }
}

