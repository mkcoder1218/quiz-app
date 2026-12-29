import { Injectable } from '@nestjs/common';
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
}
