CREATE TABLE IF NOT EXISTS games (
  id SERIAL PRIMARY KEY,
  game_state JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  prompt TEXT NOT NULL,
  options JSONB NOT NULL,
  answer TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  role VARCHAR(50) DEFAULT 'student'
);

CREATE TABLE IF NOT EXISTS scores (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  score INT NOT NULL,
  recorded_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO questions (prompt, options, answer)
SELECT * FROM (VALUES
  ('What is 1/2 + 1/4?', '["2/6", "3/4", "1/4", "3/6"]'::jsonb, '3/4'),
  ('What is 3/4 - 1/2?', '["1/4", "2/4", "2/2", "1/2"]'::jsonb, '1/4'),
  ('What is 1/3 * 3/5?', '["3/15", "4/8", "1/5", "3/8"]'::jsonb, '1/5')
) AS seed(prompt, options, answer)
WHERE NOT EXISTS (SELECT 1 FROM questions LIMIT 1);

INSERT INTO users (username, role)
SELECT * FROM (VALUES ('student1', 'student'), ('admin', 'admin')) AS seed(username, role)
WHERE NOT EXISTS (SELECT 1 FROM users LIMIT 1);
