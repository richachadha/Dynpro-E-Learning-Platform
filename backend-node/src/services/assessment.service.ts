import { AppError } from "../errors/app-error";
import { AssessmentRepository } from "../repositories/assessment.repository";
import { EnrollmentRepository } from "../repositories/enrollment.repository";
import { pool } from "../db/pool";
import { inTransaction } from "../db/query";
import { normalizeAnswer } from "../utils/normalize";

export type AttemptAnswerInput = {
  question_id: string;
  answer_text?: string;
  answer_boolean?: boolean;
  answer_option_index?: number;
};

export class AssessmentService {
  constructor(
    private readonly assessments = new AssessmentRepository(),
    private readonly enrollments = new EnrollmentRepository()
  ) {}

  async submitAttempt(input: { userId: string; assessmentId: string; answers: AttemptAnswerInput[] }) {
    const assessment = await this.assessments.getAssessmentForAttempt(input.assessmentId);
    if (!assessment) throw new AppError({ message: "Assessment not found", statusCode: 404, code: "NOT_FOUND" });

    // Enrollment required to attempt
    const enrolled = await this.enrollments.isEnrolled({ userId: input.userId, courseId: assessment.course_id });
    if (!enrolled) throw new AppError({ message: "You are not enrolled in this course", statusCode: 403, code: "FORBIDDEN" });

    if (!assessment.is_published) {
      throw new AppError({ message: "Assessment is not published", statusCode: 403, code: "FORBIDDEN" });
    }

    const attemptsSoFar = await this.assessments.countAttempts({ userId: input.userId, assessmentId: input.assessmentId });
    if (assessment.attempts_allowed > 0 && attemptsSoFar >= assessment.attempts_allowed) {
      throw new AppError({ message: "No attempts remaining", statusCode: 403, code: "FORBIDDEN" });
    }

    const answerByQuestionId = new Map(input.answers.map((a) => [a.question_id, a]));

    const client = await pool.connect();
    try {
      return await inTransaction(client, async () => {
        const attempt = await this.assessments.createAttempt(
          { userId: input.userId, assessmentId: input.assessmentId },
          client
        );

        let totalPoints = 0;
        let awardedPoints = 0;

        const results = assessment.questions.map((q) => {
          totalPoints += q.points;
          const userAnswer = answerByQuestionId.get(q.id);

          let isCorrect = false;
          let awarded = 0;

          if (q.question_type === "MULTIPLE_CHOICE") {
            const expected = q.correct_option_index;
            const actual = userAnswer?.answer_option_index;
            isCorrect = expected !== null && actual !== undefined && actual === expected;
          } else if (q.question_type === "TRUE_FALSE") {
            const expected = q.correct_boolean;
            const actual = userAnswer?.answer_boolean;
            isCorrect = expected !== null && actual !== undefined && actual === expected;
          } else if (q.question_type === "SHORT_ANSWER") {
            const accepted = (q.accepted_answers ?? []).map(normalizeAnswer);
            const actual = userAnswer?.answer_text ? normalizeAnswer(userAnswer.answer_text) : "";
            isCorrect = accepted.length > 0 && actual.length > 0 && accepted.includes(actual);
          }

          if (isCorrect) {
            awarded = q.points;
            awardedPoints += awarded;
          }

          return {
            question_id: q.id,
            is_correct: isCorrect,
            awarded_points: awarded,
            points: q.points
          };
        });

        const scorePercentage = totalPoints === 0 ? 0 : Math.round((awardedPoints / totalPoints) * 10000) / 100;
        const passed = scorePercentage >= assessment.pass_percentage;

        for (const q of assessment.questions) {
          const userAnswer = answerByQuestionId.get(q.id);
          const r = results.find((x) => x.question_id === q.id)!;
          await this.assessments.insertAttemptAnswer(
            {
              attemptId: attempt.id,
              questionId: q.id,
              answerText: userAnswer?.answer_text ?? null,
              answerBoolean: userAnswer?.answer_boolean ?? null,
              answerOptionIndex: userAnswer?.answer_option_index ?? null,
              isCorrect: r.is_correct,
              awardedPoints: r.awarded_points
            },
            client
          );
        }

        await this.assessments.finalizeAttempt(
          { attemptId: attempt.id, scorePercentage, passed },
          client
        );

        return {
          attempt_id: attempt.id,
          score_percentage: scorePercentage,
          passed,
          results
        };
      });
    } finally {
      client.release();
    }
  }
}

