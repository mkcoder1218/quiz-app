import { Injectable } from '@nestjs/common';
import { QuizRepository } from './quiz.repository';

@Injectable()
export class QuizService {
  constructor(private readonly quizRepository: QuizRepository) {}

  getCategories() {
    return this.quizRepository.findCategories();
  }
}
