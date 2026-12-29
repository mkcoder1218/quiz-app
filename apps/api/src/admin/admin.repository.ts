import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { AdminUserRecord, QuestionInput } from './admin.types';

export interface ManagedQuestionRecord {
  id: string;
  categoryId: string;
  categoryName: string;
  type: string;
  prompt: string;
  explanation: string;
  difficulty: string;
  points: number;
  config: Record<string, unknown>;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
}

@Injectable()
export class AdminRepository {
  constructor(private readonly database: DatabaseService) {}

  findAdminByEmail(email: string): Promise<AdminUserRecord | undefined> {
    return this.database.query<AdminUserRecord>(
      `SELECT id, email, password_hash, is_active
       FROM admin_users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [email],
    ).then((rows) => rows[0]);
  }

  findCategories() {
    return this.database.query<{
      id: string;
      slug: string;
      name: string;
      questionCount: number;
    }>(`SELECT c.id, c.slug, c.name, COUNT(q.id)::int AS "questionCount"
        FROM categories c LEFT JOIN questions q ON q.category_id = c.id
        GROUP BY c.id ORDER BY c.sort_order ASC, c.name ASC`);
  }

  async findQuestions(categoryId?: string): Promise<ManagedQuestionRecord[]> {
    const rows = await this.database.query<ManagedQuestionRecord>(
      `SELECT q.id, q.category_id AS "categoryId", c.name AS "categoryName", q.type,
              q.prompt, q.explanation, q.difficulty, q.points, q.config,
              COALESCE(json_agg(json_build_object(
                'id', qo.id, 'label', qo.label, 'isCorrect', qo.is_correct
              ) ORDER BY qo.sort_order) FILTER (WHERE qo.id IS NOT NULL), '[]') AS options
       FROM questions q
       JOIN categories c ON c.id = q.category_id
       LEFT JOIN question_options qo ON qo.question_id = q.id
       WHERE ($1::uuid IS NULL OR q.category_id = $1::uuid)
       GROUP BY q.id, c.name
       ORDER BY q.created_at DESC`,
      [categoryId ?? null],
    );

    return rows;
  }

  async createQuestion(input: QuestionInput): Promise<void> {
    await this.database.query(
      `WITH created AS (
         INSERT INTO questions (category_id, type, prompt, explanation, difficulty, points, config)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb) RETURNING id
       )
       INSERT INTO question_options (question_id, label, is_correct, sort_order)
       SELECT created.id, option_data.label, option_data.is_correct, option_data.sort_order
       FROM created CROSS JOIN jsonb_to_recordset($8::jsonb) AS option_data(label text, is_correct boolean, sort_order integer)`,
      [input.categoryId, input.type, input.prompt, input.explanation, input.difficulty, input.points,
        JSON.stringify({ acceptedAnswers: input.acceptedAnswers ?? [], gradingMode: input.gradingMode, modelAnswer: input.modelAnswer, rubric: input.rubric }), JSON.stringify(input.options ?? [])],
    );
  }

  async updateQuestion(id: string, input: QuestionInput): Promise<boolean> {
    const updated = await this.database.query<{ id: string }>(
      `UPDATE questions SET category_id = $1, type = $2, prompt = $3, explanation = $4,
        difficulty = $5, points = $6, config = $7::jsonb, updated_at = NOW()
       WHERE id = $8 RETURNING id`,
      [input.categoryId, input.type, input.prompt, input.explanation, input.difficulty, input.points,
        JSON.stringify({ acceptedAnswers: input.acceptedAnswers ?? [], gradingMode: input.gradingMode, modelAnswer: input.modelAnswer, rubric: input.rubric }), id],
    );

    if (!updated[0]) return false;

    await this.database.query('DELETE FROM question_options WHERE question_id = $1', [id]);
    if (input.options?.length) {
      await this.database.query(
        `INSERT INTO question_options (question_id, label, is_correct, sort_order)
         SELECT $1, option_data.label, option_data.is_correct, option_data.sort_order
         FROM jsonb_to_recordset($2::jsonb) AS option_data(label text, is_correct boolean, sort_order integer)`,
        [id, JSON.stringify(input.options)],
      );
    }
    return true;
  }

  async deleteQuestion(id: string): Promise<boolean> {
    const deleted = await this.database.query<{ id: string }>(
      'DELETE FROM questions WHERE id = $1 RETURNING id', [id],
    );
    return Boolean(deleted[0]);
  }
}
