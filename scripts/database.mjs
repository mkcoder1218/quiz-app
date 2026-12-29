import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required to run database migrations.');

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

try {
  for (const migration of ['001_init.sql', '002_seed.sql']) {
    const filePath = join(process.cwd(), 'apps/api/src/database/migrations', migration);
    await pool.query(await readFile(filePath, 'utf8'));
    console.log(`Applied ${migration}`);
  }
} finally {
  await pool.end();
}
