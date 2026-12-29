import type { Request } from 'express';

export interface AdminUserRecord {
  id: string;
  email: string;
  password_hash: string;
  is_active: boolean;
}

export interface AdminIdentity {
  id: string;
  email: string;
}

export interface AdminRequest extends Request {
  admin?: AdminIdentity;
}

export type ManagedQuestionType = 'single-choice' | 'short-answer' | 'long-answer';
export type LongAnswerGradingMode = 'self-review' | 'admin-review' | 'ai-score';

export interface QuestionOptionInput {
  label: string;
  isCorrect: boolean;
}

export interface QuestionInput {
  categoryId: string;
  type: ManagedQuestionType;
  prompt: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  acceptedAnswers?: string[];
  gradingMode?: LongAnswerGradingMode;
  modelAnswer?: string;
  rubric?: string;
  options?: QuestionOptionInput[];
}
