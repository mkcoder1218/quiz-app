import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  questionCount: number;
}

export interface PublicQuestion {
  id: string;
  type: 'single-choice' | 'short-answer' | 'long-answer';
  prompt: string;
  points: number;
  options: Array<{ id: string; label: string }>;
}

export interface AnswerFeedback {
  questionId: string;
  correct: boolean;
  score: number;
  explanation: string;
  isComplete: boolean;
  totalScore: number;
  maxScore: number;
  nextQuestion: PublicQuestion | null;
  requiresSelfRating?: boolean;
  modelAnswer?: string;
  rubric?: string;
}

@Injectable()
export class QuizRepository {
  constructor(private readonly database: DatabaseService) {}

  findCategories(): Promise<CategoryRecord[]> {
    return this.database.query<CategoryRecord>(`
      SELECT c.id, c.slug, c.name, c.description, c.color, c.icon,
             COUNT(q.id)::int AS "questionCount"
      FROM categories c
      LEFT JOIN questions q ON q.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.name ASC
    `);
  }

  async startAttempt(categorySlug: string, questionLimit = 10) {
    const category = await this.database.query<{ id: string; name: string }>(
      'SELECT id, name FROM categories WHERE slug = $1 LIMIT 1', [categorySlug],
    );
    if (!category[0]) throw new NotFoundException('Category not found.');

    const questions = await this.findRandomQuestions(category[0].id, questionLimit);
    if (!questions.length) throw new NotFoundException('This category has no questions yet.');

    const maxScore = questions.reduce((total, question) => total + question.points, 0);
    return this.database.transaction(async (client) => {
      const quiz = await client.query<{ id: string }>(
        `INSERT INTO quizzes (category_id, title, question_count)
         VALUES ($1, $2, $3) RETURNING id`,
        [category[0].id, `${category[0].name} challenge`, questions.length],
      );
      for (const [index, question] of questions.entries()) {
        await client.query(
          `INSERT INTO quiz_questions (quiz_id, question_id, question_order) VALUES ($1, $2, $3)`,
          [quiz.rows[0].id, question.id, index + 1],
        );
      }
      const attempt = await client.query<{ id: string }>(
        `INSERT INTO attempts (quiz_id, total_score, max_score) VALUES ($1, 0, $2) RETURNING id`,
        [quiz.rows[0].id, maxScore],
      );
      return {
        attemptId: attempt.rows[0].id,
        categoryName: category[0].name,
        totalQuestions: questions.length,
        maxScore,
        question: questions[0],
      };
    });
  }

  async submitAnswer(attemptId: string, questionId: string, response: unknown): Promise<AnswerFeedback> {
    return this.database.transaction(async (client) => {
      const attempt = await client.query<{ id: string; quiz_id: string; total_score: number; max_score: number }>(
        `SELECT id, quiz_id, total_score, max_score FROM attempts WHERE id = $1 FOR UPDATE`, [attemptId],
      );
      if (!attempt.rows[0]) throw new NotFoundException('Quiz attempt not found.');

      const question = await client.query<{
        id: string; type: 'single-choice' | 'short-answer' | 'long-answer'; prompt: string; explanation: string;
        points: number; config: { acceptedAnswers?: string[]; gradingMode?: string; modelAnswer?: string; rubric?: string };
      }>(
        `SELECT q.id, q.type, q.prompt, q.explanation, q.points, q.config
         FROM questions q JOIN quiz_questions qq ON qq.question_id = q.id
         WHERE qq.quiz_id = $1 AND q.id = $2`, [attempt.rows[0].quiz_id, questionId],
      );
      if (!question.rows[0]) throw new NotFoundException('Question is not part of this quiz.');

      const alreadyAnswered = await client.query('SELECT 1 FROM answers WHERE attempt_id = $1 AND question_id = $2', [attemptId, questionId]);
      if (alreadyAnswered.rowCount) throw new BadRequestException('This question has already been answered.');

      if (question.rows[0].type === 'long-answer') {
        if ((question.rows[0].config.gradingMode ?? 'self-review') !== 'self-review') {
          throw new BadRequestException('This long-answer grading mode is not enabled yet.');
        }
        const value = response && typeof response === 'object' ? response as Record<string, unknown> : {};
        const text = String(value.text ?? '').trim();
        if (!text) throw new BadRequestException('A long answer is required.');
        const snapshot = await this.getQuestionSnapshot(client, questionId);
        await client.query(
          `INSERT INTO answers (attempt_id, question_id, question_snapshot, response, score, grading_status)
           VALUES ($1, $2, $3::jsonb, $4::jsonb, 0, 'self-review-pending')`,
          [attemptId, questionId, JSON.stringify(snapshot), JSON.stringify({ text })],
        );
        return {
          questionId, correct: false, score: 0, explanation: question.rows[0].explanation,
          isComplete: false, totalScore: attempt.rows[0].total_score, maxScore: attempt.rows[0].max_score,
          nextQuestion: null, requiresSelfRating: true,
          modelAnswer: question.rows[0].config.modelAnswer ?? '', rubric: question.rows[0].config.rubric ?? '',
        };
      }

      const correct = await this.gradeAnswer(client, question.rows[0], response);
      const score = correct ? question.rows[0].points : 0;
      const snapshot = await this.getQuestionSnapshot(client, questionId);
      await client.query(
        `INSERT INTO answers (attempt_id, question_id, question_snapshot, response, score)
         VALUES ($1, $2, $3::jsonb, $4::jsonb, $5)`,
        [attemptId, questionId, JSON.stringify(snapshot), JSON.stringify(response ?? null), score],
      );
      const updated = await client.query<{ total_score: number; max_score: number }>(
        `UPDATE attempts SET total_score = total_score + $1 WHERE id = $2 RETURNING total_score, max_score`, [score, attemptId],
      );
      const nextQuestion = await this.findNextQuestion(client, attempt.rows[0].quiz_id, attemptId);
      const isComplete = !nextQuestion;
      if (isComplete) await client.query('UPDATE attempts SET completed_at = COALESCE(completed_at, NOW()) WHERE id = $1', [attemptId]);

      return {
        questionId, correct, score, explanation: question.rows[0].explanation, isComplete,
        totalScore: updated.rows[0].total_score, maxScore: updated.rows[0].max_score, nextQuestion,
      };
    });
  }

  async rateSelfReview(attemptId: string, questionId: string, rating: string): Promise<AnswerFeedback> {
    if (!['full', 'partial', 'none'].includes(rating)) throw new BadRequestException('Self-rating is invalid.');

    return this.database.transaction(async (client) => {
      const attempt = await client.query<{ quiz_id: string; total_score: number; max_score: number }>(
        'SELECT quiz_id, total_score, max_score FROM attempts WHERE id = $1 FOR UPDATE', [attemptId],
      );
      if (!attempt.rows[0]) throw new NotFoundException('Quiz attempt not found.');

      const answer = await client.query<{ id: string; points: number; explanation: string; response: Record<string, unknown>; grading_status: string }>(
        `SELECT a.id, q.points, q.explanation, a.response, a.grading_status
         FROM answers a JOIN questions q ON q.id = a.question_id
         WHERE a.attempt_id = $1 AND a.question_id = $2 FOR UPDATE`, [attemptId, questionId],
      );
      if (!answer.rows[0]) throw new NotFoundException('Answer not found.');
      if (answer.rows[0].grading_status !== 'self-review-pending') throw new BadRequestException('This answer has already been rated.');

      const score = rating === 'full' ? answer.rows[0].points : rating === 'partial' ? Math.floor(answer.rows[0].points / 2) : 0;
      const correct = rating === 'full';
      await client.query(
        `UPDATE answers SET score = $1, grading_status = 'self-reviewed', response = response || $2::jsonb WHERE id = $3`,
        [score, JSON.stringify({ selfRating: rating }), answer.rows[0].id],
      );
      const updated = await client.query<{ total_score: number; max_score: number }>(
        'UPDATE attempts SET total_score = total_score + $1 WHERE id = $2 RETURNING total_score, max_score', [score, attemptId],
      );
      const nextQuestion = await this.findNextQuestion(client, attempt.rows[0].quiz_id, attemptId);
      const isComplete = !nextQuestion;
      if (isComplete) await client.query('UPDATE attempts SET completed_at = COALESCE(completed_at, NOW()) WHERE id = $1', [attemptId]);

      return {
        questionId, correct, score, explanation: answer.rows[0].explanation, isComplete,
        totalScore: updated.rows[0].total_score, maxScore: updated.rows[0].max_score, nextQuestion,
      };
    });
  }

  async getResult(attemptId: string) {
    const result = await this.database.query<{ id: string; totalScore: number; maxScore: number; startedAt: string; completedAt: string | null; answeredCount: number }>(
      `SELECT a.id, a.total_score AS "totalScore", a.max_score AS "maxScore",
              a.started_at AS "startedAt", a.completed_at AS "completedAt",
              COUNT(answer.id)::int AS "answeredCount"
       FROM attempts a LEFT JOIN answers answer ON answer.attempt_id = a.id
       WHERE a.id = $1 GROUP BY a.id`, [attemptId],
    );
    if (!result[0]) throw new NotFoundException('Quiz attempt not found.');
    return result[0];
  }

  private findRandomQuestions(categoryId: string, limit: number): Promise<PublicQuestion[]> {
    return this.database.query<PublicQuestion>(
      `SELECT q.id, q.type, q.prompt, q.points,
              COALESCE(json_agg(json_build_object('id', qo.id, 'label', qo.label)
                ORDER BY qo.sort_order) FILTER (WHERE qo.id IS NOT NULL), '[]') AS options
       FROM questions q LEFT JOIN question_options qo ON qo.question_id = q.id
       WHERE q.category_id = $1 GROUP BY q.id ORDER BY RANDOM() LIMIT $2`, [categoryId, limit],
    );
  }

  private async findNextQuestion(client: PoolClient, quizId: string, attemptId: string): Promise<PublicQuestion | null> {
    const questions = await client.query<PublicQuestion>(
      `SELECT q.id, q.type, q.prompt, q.points,
              COALESCE(json_agg(json_build_object('id', qo.id, 'label', qo.label)
                ORDER BY qo.sort_order) FILTER (WHERE qo.id IS NOT NULL), '[]') AS options
       FROM quiz_questions qq JOIN questions q ON q.id = qq.question_id
       LEFT JOIN question_options qo ON qo.question_id = q.id
       WHERE qq.quiz_id = $1 AND q.id NOT IN (SELECT question_id FROM answers WHERE attempt_id = $2)
       GROUP BY q.id, qq.question_order ORDER BY qq.question_order ASC LIMIT 1`, [quizId, attemptId],
    );
    return questions.rows[0] ?? null;
  }

  private async gradeAnswer(client: PoolClient, question: { type: string; config: { acceptedAnswers?: string[] } }, response: unknown) {
    const value = response && typeof response === 'object' ? response as Record<string, unknown> : {};
    if (question.type === 'single-choice') {
      const option = await client.query<{ is_correct: boolean }>(
        'SELECT is_correct FROM question_options WHERE id = $1', [String(value.optionId ?? '')],
      );
      return Boolean(option.rows[0]?.is_correct);
    }
    const answer = String(value.text ?? '').trim().toLowerCase();
    return (question.config.acceptedAnswers ?? []).some((accepted) => accepted.trim().toLowerCase() === answer);
  }

  private async getQuestionSnapshot(client: PoolClient, questionId: string) {
    const snapshot = await client.query(
      `SELECT q.id, q.type, q.prompt, q.explanation, q.difficulty, q.points, q.config,
              COALESCE(json_agg(json_build_object('id', qo.id, 'label', qo.label, 'isCorrect', qo.is_correct)
                ORDER BY qo.sort_order) FILTER (WHERE qo.id IS NOT NULL), '[]') AS options
       FROM questions q LEFT JOIN question_options qo ON qo.question_id = q.id
       WHERE q.id = $1 GROUP BY q.id`, [questionId],
    );
    return snapshot.rows[0];
  }
}
