import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('categories')
  @UseGuards(AdminGuard)
  getCategories() { return this.adminService.getCategories(); }

  @Get('questions')
  @UseGuards(AdminGuard)
  getQuestions(@Query('categoryId') categoryId?: string) { return this.adminService.getQuestions(categoryId); }

  @Post('questions')
  @UseGuards(AdminGuard)
  createQuestion(@Body() body: unknown) { return this.adminService.createQuestion(body); }

  @Patch('questions/:id')
  @UseGuards(AdminGuard)
  updateQuestion(@Param('id') id: string, @Body() body: unknown) { return this.adminService.updateQuestion(id, body); }

  @Delete('questions/:id')
  @UseGuards(AdminGuard)
  deleteQuestion(@Param('id') id: string) { return this.adminService.deleteQuestion(id); }
}
