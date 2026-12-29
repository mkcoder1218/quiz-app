import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes, scryptSync } from 'node:crypto';
import pg from 'pg';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required to run database migrations.');

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

try {
  for (const migration of ['001_init.sql', '002_seed.sql', '003_admin.sql', '004_quiz_attempts.sql', '005_seed_short_answer_config.sql', '006_seed_long_answer.sql']) {
    const filePath = join(process.cwd(), 'apps/api/src/database/migrations', migration);
    await pool.query(await readFile(filePath, 'utf8'));
    console.log(`Applied ${migration}`);
  }

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@quiz.app';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  const salt = randomBytes(16).toString('base64url');
  const digest = scryptSync(adminPassword, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 }).toString('base64url');
  const passwordHash = `scrypt$16384$8$1$${salt}$${digest}`;
  await pool.query(
    `INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING`,
    [adminEmail, passwordHash],
  );
  console.log(`Ensured admin account ${adminEmail}`);
} finally {
  await pool.end();
}
