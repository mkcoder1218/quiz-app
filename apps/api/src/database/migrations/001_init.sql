CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL, description TEXT NOT NULL, color VARCHAR(40) NOT NULL,
  icon VARCHAR(20) NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL CHECK (type IN ('single-choice', 'multiple-select', 'short-answer', 'long-answer')),
  prompt TEXT NOT NULL, explanation TEXT NOT NULL,
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  points INTEGER NOT NULL DEFAULT 1 CHECK (points > 0), config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  label TEXT NOT NULL, is_correct BOOLEAN NOT NULL DEFAULT FALSE, sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title VARCHAR(180) NOT NULL, difficulty VARCHAR(20) CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_count INTEGER NOT NULL CHECK (question_count > 0), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE, question_id UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  question_order INTEGER NOT NULL, PRIMARY KEY (quiz_id, question_id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), quiz_id UUID REFERENCES quizzes(id) ON DELETE SET NULL,
  user_id VARCHAR(160), total_score INTEGER NOT NULL DEFAULT 0, max_score INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), attempt_id UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT, question_snapshot JSONB NOT NULL,
  response JSONB NOT NULL, score INTEGER NOT NULL DEFAULT 0, grading_status VARCHAR(30) NOT NULL DEFAULT 'graded',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS questions_category_id_idx ON questions(category_id);
CREATE INDEX IF NOT EXISTS questions_difficulty_idx ON questions(difficulty);
CREATE INDEX IF NOT EXISTS question_options_question_id_idx ON question_options(question_id);
CREATE INDEX IF NOT EXISTS quizzes_category_id_idx ON quizzes(category_id);
CREATE INDEX IF NOT EXISTS quiz_questions_question_id_idx ON quiz_questions(question_id);
CREATE INDEX IF NOT EXISTS attempts_user_id_score_idx ON attempts(user_id, total_score DESC);
CREATE INDEX IF NOT EXISTS answers_attempt_id_idx ON answers(attempt_id);
