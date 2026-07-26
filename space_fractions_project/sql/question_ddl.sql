CREATE TABLE questions (
  id SERIAL PRIMARY KEY,
  prompt TEXT NOT NULL,
  options JSONB NOT NULL,
  answer TEXT NOT NULL
);
