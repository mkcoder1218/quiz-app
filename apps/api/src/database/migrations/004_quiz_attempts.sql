CREATE UNIQUE INDEX IF NOT EXISTS answers_attempt_question_unique_idx
  ON answers(attempt_id, question_id);
