export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export type QuestionType = 'single-choice' | 'multiple-select' | 'short-answer' | 'long-answer';

export interface QuizCategory {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly questionCount: number;
  readonly color: string;
  readonly icon: string;
}

export interface QuizSummary {
  readonly id: string;
  readonly title: string;
  readonly categoryId: string;
  readonly difficulty: QuizDifficulty;
  readonly questionCount: number;
  readonly estimatedMinutes: number;
}

export interface QuestionOption {
  readonly id: string;
  readonly label: string;
}

export interface Question {
  readonly id: string;
  readonly type: QuestionType;
  readonly prompt: string;
  readonly options?: readonly QuestionOption[];
  readonly points: number;
}
