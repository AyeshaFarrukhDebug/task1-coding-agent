const crypto = require('crypto');
const { Pool } = require('pg');

const DEFAULT_USERS = [
  { id: 1, username: 'student1', role: 'student' },
  { id: 2, username: 'admin', role: 'admin' }
];

const DEFAULT_SCORES = [
  { id: 1, user_id: 1, score: 80, date: new Date().toISOString() },
  { id: 2, user_id: 2, score: 95, date: new Date().toISOString() }
];

let pool = null;
let useMemory = true;
let memoryUsers = DEFAULT_USERS.map((u) => ({ ...u }));
let memoryScores = DEFAULT_SCORES.map((s) => ({ ...s }));

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function createToken(user) {
  const payload = {
    userId: user.id,
    username: user.username,
    role: user.role
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

async function init() {
  if (!process.env.DATABASE_URL) {
    return;
  }

  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('SELECT 1');
  useMemory = false;

  const count = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if (count.rows[0].count === 0) {
    for (const user of DEFAULT_USERS) {
      await pool.query(
        'INSERT INTO users (username, role, password_hash) VALUES ($1, $2, $3)',
        [user.username, user.role, hashPassword('password123')]
      );
    }
  }
}

async function login(username, password) {
  if (useMemory) {
    let user = memoryUsers.find((u) => u.username === username);
    if (!user) {
      user = {
        id: memoryUsers.length + 1,
        username,
        role: username === 'admin' ? 'admin' : 'student'
      };
      memoryUsers.push(user);
    }
    return { user, token: createToken(user) };
  }

  let result = await pool.query(
    'SELECT id, username, role, password_hash FROM users WHERE username = $1',
    [username]
  );

  if (!result.rows[0]) {
    const role = username === 'admin' ? 'admin' : 'student';
    result = await pool.query(
      'INSERT INTO users (username, role, password_hash) VALUES ($1, $2, $3) RETURNING id, username, role',
      [username, role, hashPassword(password || 'password123')]
    );
  }

  const user = result.rows[0];
  return { user: { id: user.id, username: user.username, role: user.role }, token: createToken(user) };
}

async function getScores() {
  if (useMemory) {
    return memoryScores.map((score) => {
      const user = memoryUsers.find((u) => u.id === score.user_id);
      return {
        id: score.id,
        username: user ? user.username : 'Unknown',
        score: score.score,
        date: score.date
      };
    });
  }

  const result = await pool.query(`
    SELECT s.id, u.username, s.score, s.recorded_at AS date
    FROM scores s
    JOIN users u ON u.id = s.user_id
    ORDER BY s.recorded_at DESC
  `);

  return result.rows.map((row) => ({
    id: row.id,
    username: row.username,
    score: row.score,
    date: row.date
  }));
}

async function recordScore(userId, score) {
  if (useMemory) {
    const newScore = {
      id: memoryScores.length + 1,
      user_id: parseInt(userId, 10),
      score: parseInt(score, 10),
      date: new Date().toISOString()
    };
    memoryScores.push(newScore);
    return newScore;
  }

  const result = await pool.query(
    'INSERT INTO scores (user_id, score) VALUES ($1, $2) RETURNING id, user_id, score, recorded_at AS date',
    [userId, score]
  );
  return result.rows[0];
}

async function getUserScore(userId) {
  if (useMemory) {
    const userScores = memoryScores.filter((s) => s.user_id === parseInt(userId, 10));
    const best = userScores.reduce((max, s) => Math.max(max, s.score), 0);
    return { userId: parseInt(userId, 10), score: best };
  }

  const result = await pool.query(
    'SELECT COALESCE(MAX(score), 0) AS score FROM scores WHERE user_id = $1',
    [userId]
  );
  return { userId: parseInt(userId, 10), score: result.rows[0].score };
}


module.exports = {
  init,
  login,
  getScores,
  recordScore,
  getUserScore,
  createToken,
  isUsingDatabase: () => !useMemory
};
