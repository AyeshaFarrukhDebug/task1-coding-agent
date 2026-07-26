const express = require('express');
const db = require('./db');
const { requireAuth } = require('./auth');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user-component', storage: db.isUsingDatabase() ? 'postgres' : 'memory' });
});

app.post('/users/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'username is required' });
  }

  try {
    const { user, token } = await db.login(username, password);
    res.json({
      message: 'Login successful',
      token,
      userId: user.id,
      username: user.username,
      role: user.role
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/scores', async (_req, res) => {
  try {
    const scores = await db.getScores();
    res.json(scores);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load scores' });
  }
});

app.get('/users/:id/score', requireAuth, async (req, res) => {
  try {
    const score = await db.getUserScore(req.params.id);
    res.json(score);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load user score' });
  }
});

app.post('/scores', requireAuth, async (req, res) => {
  const { user_id, score } = req.body;
  if (user_id === undefined || score === undefined) {
    return res.status(400).json({ error: 'user_id and score are required' });
  }

  try {
    const saved = await db.recordScore(user_id, score);
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record score' });
  }
});

module.exports = app;
