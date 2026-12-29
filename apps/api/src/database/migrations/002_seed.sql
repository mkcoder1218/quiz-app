INSERT INTO categories (slug, name, description, color, icon, sort_order) VALUES
('technology', 'Technology', 'Programming, software, AI, and the web.', 'violet', '</>', 1),
('science', 'Science', 'Explore the world through physics, biology, and chemistry.', 'blue', '✦', 2),
('history', 'History', 'People, places, and moments that shaped our world.', 'amber', '◈', 3),
('sports', 'Sports', 'Test your knowledge across the world of competition.', 'green', '↗', 4),
('general-knowledge', 'General knowledge', 'A little bit of everything for curious minds.', 'rose', '?', 5),
('business', 'Business', 'Companies, markets, leadership, and entrepreneurship.', 'cyan', '↗', 6)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
color = EXCLUDED.color, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order;

INSERT INTO questions (category_id, type, prompt, explanation, difficulty, points)
SELECT c.id, seed.type, seed.prompt, seed.explanation, seed.difficulty, seed.points
FROM categories c JOIN (VALUES
('technology','single-choice','Which language runs natively in web browsers?','JavaScript is the standard programming language executed by web browsers.','easy',1),
('technology','short-answer','What does HTTP stand for?','HTTP means Hypertext Transfer Protocol.','easy',1),
('science','single-choice','What is the chemical symbol for water?','Water is represented as H2O: two hydrogen atoms and one oxygen atom.','easy',1),
('science','single-choice','Which planet is known as the Red Planet?','Mars appears reddish because iron minerals in its soil oxidize.','easy',1),
('history','single-choice','Which ancient civilization built the pyramids at Giza?','The pyramids at Giza were built in ancient Egypt during the Fourth Dynasty.','easy',1),
('history','short-answer','In which year did the Berlin Wall fall?','The Berlin Wall fell in 1989, a major turning point in the end of the Cold War.','medium',2),
('sports','single-choice','How many players are on the field for one soccer team?','A soccer team has eleven players on the field during normal play.','easy',1),
('sports','short-answer','What sport is played at Wimbledon?','Wimbledon is one of the four Grand Slam tennis tournaments.','easy',1),
('general-knowledge','single-choice','What is the capital city of Ethiopia?','Addis Ababa is the capital and largest city of Ethiopia.','easy',1),
('general-knowledge','single-choice','How many continents are there?','The commonly used geographic model recognizes seven continents.','easy',1),
('business','single-choice','What does IPO stand for?','IPO means Initial Public Offering.','medium',2),
('business','short-answer','What is the term for revenue minus expenses?','Revenue minus expenses is commonly called profit or net income.','easy',1)
) AS seed(slug,type,prompt,explanation,difficulty,points) ON c.slug=seed.slug
WHERE NOT EXISTS (SELECT 1 FROM questions q WHERE q.category_id=c.id AND q.prompt=seed.prompt);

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

INSERT INTO question_options (question_id, label, is_correct, sort_order)
SELECT q.id, option_data.label, option_data.is_correct, option_data.sort_order
FROM questions q JOIN (VALUES
('Which language runs natively in web browsers?','JavaScript',TRUE,1),('Which language runs natively in web browsers?','Python',FALSE,2),('Which language runs natively in web browsers?','C#',FALSE,3),
('What is the chemical symbol for water?','H2O',TRUE,1),('What is the chemical symbol for water?','CO2',FALSE,2),('What is the chemical symbol for water?','O2',FALSE,3),
('Which planet is known as the Red Planet?','Mars',TRUE,1),('Which planet is known as the Red Planet?','Venus',FALSE,2),('Which planet is known as the Red Planet?','Jupiter',FALSE,3),
('Which ancient civilization built the pyramids at Giza?','Ancient Egypt',TRUE,1),('Which ancient civilization built the pyramids at Giza?','Ancient Rome',FALSE,2),('Which ancient civilization built the pyramids at Giza?','Maya civilization',FALSE,3),
('How many players are on the field for one soccer team?','11',TRUE,1),('How many players are on the field for one soccer team?','9',FALSE,2),('How many players are on the field for one soccer team?','12',FALSE,3),
('What is the capital city of Ethiopia?','Addis Ababa',TRUE,1),('What is the capital city of Ethiopia?','Nairobi',FALSE,2),('What is the capital city of Ethiopia?','Kigali',FALSE,3),
('How many continents are there?','7',TRUE,1),('How many continents are there?','5',FALSE,2),('How many continents are there?','9',FALSE,3),
('What does IPO stand for?','Initial Public Offering',TRUE,1),('What does IPO stand for?','Internal Price Option',FALSE,2),('What does IPO stand for?','International Purchase Order',FALSE,3)
) AS option_data(prompt,label,is_correct,sort_order) ON q.prompt=option_data.prompt
WHERE NOT EXISTS (SELECT 1 FROM question_options qo WHERE qo.question_id=q.id AND qo.label=option_data.label);
