import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AdminRepository } from './admin.repository';
import type { LongAnswerGradingMode, QuestionInput } from './admin.types';

@Injectable()
export class AdminService {
  constructor(private readonly repository: AdminRepository) {}

  getCategories() { return this.repository.findCategories(); }

  getQuestions(categoryId?: string) { return this.repository.findQuestions(categoryId); }

  createQuestion(input: unknown) {
    const question = this.validateQuestion(input);
    return this.repository.createQuestion(question).then(() => ({ success: true }));
  }

  updateQuestion(id: string, input: unknown) {
    const question = this.validateQuestion(input);
    return this.repository.updateQuestion(id, question).then((updated) => {
      if (!updated) throw new NotFoundException('Question not found.');
      return { success: true };
    });
  }

  deleteQuestion(id: string) {
    return this.repository.deleteQuestion(id).then((deleted) => {
      if (!deleted) throw new NotFoundException('Question not found.');
      return { success: true };
    });
  }

  private validateQuestion(input: unknown): QuestionInput {
    if (!input || typeof input !== 'object') throw new BadRequestException('Question data is required.');
    const value = input as Record<string, unknown>;
    const type = value.type;
    const difficulty = value.difficulty;
    if (!['single-choice', 'short-answer', 'long-answer'].includes(String(type))) throw new BadRequestException('Question type is invalid.');
    if (!['easy', 'medium', 'hard'].includes(String(difficulty))) throw new BadRequestException('Difficulty is invalid.');
    const prompt = String(value.prompt ?? '').trim();
    const explanation = String(value.explanation ?? '').trim();
    const categoryId = String(value.categoryId ?? '').trim();
    const points = Number(value.points);
    if (!categoryId || !prompt || !explanation || !Number.isInteger(points) || points < 1 || points > 100) {
      throw new BadRequestException('Category, prompt, explanation, and valid points are required.');
    }

    const options = Array.isArray(value.options)
      ? value.options.map((option, index) => {
        const data = option as Record<string, unknown>;
        return { label: String(data.label ?? '').trim(), isCorrect: Boolean(data.isCorrect), sortOrder: index + 1 };
      }).filter((option) => option.label)
      : [];
    const acceptedAnswers = Array.isArray(value.acceptedAnswers)
      ? value.acceptedAnswers.map(String).map((answer) => answer.trim()).filter(Boolean)
      : [];
    const gradingMode = String(value.gradingMode ?? 'self-review');
    const modelAnswer = String(value.modelAnswer ?? '').trim();
    const rubric = String(value.rubric ?? '').trim();

    if (!['self-review', 'admin-review', 'ai-score'].includes(gradingMode)) {
      throw new BadRequestException('Long-answer grading mode is invalid.');
    }

    if (type === 'single-choice' && (options.length < 2 || options.filter((option) => option.isCorrect).length !== 1)) {
      throw new BadRequestException('Single-choice questions need at least two options and one correct answer.');
    }
    if (type === 'short-answer' && acceptedAnswers.length === 0) {
      throw new BadRequestException('Short-answer questions need at least one accepted answer.');
    }
    if (type === 'long-answer' && (!modelAnswer || !rubric)) {
      throw new BadRequestException('Long-answer questions need a model answer and rubric.');
    }

    return { categoryId, type: type as QuestionInput['type'], prompt, explanation, difficulty: difficulty as QuestionInput['difficulty'], points, acceptedAnswers, gradingMode: gradingMode as LongAnswerGradingMode, modelAnswer, rubric, options };
  }
}
