import { Controller, Get } from '@nestjs/common';
import { QuizService } from './quiz.service';

@Controller('categories')
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Get()
  getCategories() {
    return this.quizService.getCategories();
  }
}
