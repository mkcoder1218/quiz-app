import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { QuizService } from './quiz.service';

@Controller()
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Get('categories')
  getCategories() { return this.quizService.getCategories(); }

  @Post('quizzes/start')
  startQuiz(@Body() body: { categorySlug?: string }) {
    return this.quizService.startQuiz(String(body.categorySlug ?? '').trim());
  }

  @Post('quizzes/:attemptId/answers')
  submitAnswer(@Param('attemptId') attemptId: string, @Body() body: { questionId?: string; response?: unknown }) {
    return this.quizService.submitAnswer(attemptId, String(body.questionId ?? ''), body.response);
  }

  @Get('quizzes/:attemptId/result')
  getResult(@Param('attemptId') attemptId: string) { return this.quizService.getResult(attemptId); }
}
