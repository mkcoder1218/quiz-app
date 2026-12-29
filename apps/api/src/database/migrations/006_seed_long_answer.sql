INSERT INTO questions (category_id, type, prompt, explanation, difficulty, points, config)
SELECT c.id, 'long-answer',
       'Explain one important benefit of using version control.',
       'Version control records changes over time, supports collaboration, and makes it possible to restore an earlier version when needed.',
       'medium', 2,
       jsonb_build_object(
         'gradingMode', 'self-review',
         'modelAnswer', 'Version control keeps a history of changes so people can collaborate safely, review work, and restore an earlier version when something goes wrong.',
         'rubric', 'A strong answer mentions change history and at least one practical benefit such as collaboration, review, branching, or restoring previous versions.'
       )
FROM categories c
WHERE c.slug = 'technology'
  AND NOT EXISTS (
    SELECT 1 FROM questions q
    WHERE q.category_id = c.id
      AND q.prompt = 'Explain one important benefit of using version control.'
  );
