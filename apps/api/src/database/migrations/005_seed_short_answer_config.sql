UPDATE questions
SET config = jsonb_build_object('acceptedAnswers', CASE prompt
  WHEN 'What does HTTP stand for?' THEN jsonb_build_array('Hypertext Transfer Protocol')
  WHEN 'In which year did the Berlin Wall fall?' THEN jsonb_build_array('1989')
  WHEN 'What sport is played at Wimbledon?' THEN jsonb_build_array('Tennis')
  WHEN 'What is the term for revenue minus expenses?' THEN jsonb_build_array('Profit', 'Net income')
  ELSE COALESCE(config->'acceptedAnswers', '[]'::jsonb)
END)
WHERE type = 'short-answer'
  AND prompt IN (
    'What does HTTP stand for?',
    'In which year did the Berlin Wall fall?',
    'What sport is played at Wimbledon?',
    'What is the term for revenue minus expenses?'
  );
