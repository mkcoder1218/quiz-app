import { BadRequestException, Injectable } from '@nestjs/common';
import { QuizRepository } from './quiz.repository';

@Injectable()
export class QuizService {
  constructor(private readonly quizRepository: QuizRepository) {}

  getCategories() { return this.quizRepository.findCategories(); }

  startQuiz(categorySlug: string) { return this.quizRepository.startAttempt(categorySlug, 10); }

  submitAnswer(attemptId: string, questionId: string, response: unknown) {
    if (!attemptId || !questionId) throw new BadRequestException('Attempt and question are required.');
    return this.quizRepository.submitAnswer(attemptId, questionId, response);
  }

  getResult(attemptId: string) { return this.quizRepository.getResult(attemptId); }
}
