CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  role VARCHAR(50) DEFAULT 'student'
);

CREATE TABLE scores (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  score INT NOT NULL,
  recorded_at TIMESTAMP DEFAULT NOW()
);
