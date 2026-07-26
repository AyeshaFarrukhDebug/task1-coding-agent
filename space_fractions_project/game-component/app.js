const express = require('express');
const axios = require('axios');
const db = require('./db');

const app = express();
app.use(express.json());

const sessions = {};

const QUESTION_SERVICE_URL = process.env.QUESTION_SERVICE_URL || 'http://localhost:3001';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002';

const HELP_TEXT = {
  title: 'Space Fractions Help',
  instructions: [
    'Start a game with GET /play?userId=1',
    'Answer each fraction question with POST /submit-answer',
    'View the leaderboard with GET /scores on the user service',
    'Admins can add questions with POST /questions using an admin token'
  ],
  exampleFlow: {
    start: 'GET /play?userId=1',
    answer: 'POST /submit-answer { "sessionId": "...", "answer": "3/4" }',
    scores: 'GET /scores'
  }
};

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'game-component',
    storage: db.isUsingDatabase() ? 'postgres' : 'memory'
  });
});

app.get('/help', (_req, res) => {
  res.json(HELP_TEXT);
});

app.get('/play', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId, 10) || 1;
    const response = await axios.get(`${QUESTION_SERVICE_URL}/questions`);
    const gameQuestions = response.data;

    if (!gameQuestions || gameQuestions.length === 0) {
      return res.status(500).json({ error: 'No questions available from curriculum' });
    }

    const sessionId = `session_${Date.now()}`;
    sessions[sessionId] = {
      userId,
      questions: gameQuestions,
      currentQuestionIdx: 0,
      score: 0
    };

    const firstQuestion = gameQuestions[0];
    res.json({
      message: 'Game started successfully!',
      sessionId,
      question: {
        id: firstQuestion.id,
        prompt: firstQuestion.prompt,
        options: firstQuestion.options
      }
    });
  } catch (err) {
    console.error('Error communicating with QuestionComponent:', err.message);
    res.status(500).json({ error: 'Failed to initialize game logic from curriculum service' });
  }
});

app.post('/submit-answer', async (req, res) => {
  const { sessionId, answer } = req.body;
  if (!sessionId || answer === undefined) {
    return res.status(400).json({ error: 'sessionId and answer are required' });
  }

  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Invalid or expired game session' });
  }

  const currentQuestion = session.questions[session.currentQuestionIdx];
  let isCorrect = false;

  try {
    const check = await axios.post(`${QUESTION_SERVICE_URL}/questions/check-answer`, {
      id: currentQuestion.id,
      answer
    });
    isCorrect = check.data.correct;
  } catch (err) {
    console.error('Error checking answer:', err.message);
    return res.status(500).json({ error: 'Failed to validate answer' });
  }

  if (isCorrect) {
    session.score += 10;
  }

  session.currentQuestionIdx += 1;

  if (session.currentQuestionIdx >= session.questions.length) {
    const finalScore = session.score;
    const userId = session.userId;
    delete sessions[sessionId];

    try {
      await db.saveGameState({ userId, finalScore, completedAt: new Date().toISOString() });
      const login = await axios.post(`${USER_SERVICE_URL}/users/login`, { username: `player_${userId}` });
      await axios.post(
        `${USER_SERVICE_URL}/scores`,
        { user_id: userId, score: finalScore },
        { headers: { Authorization: `Bearer ${login.data.token}` } }
      );

      return res.json({
        message: 'Game Over!',
        finalScore,
        correct: isCorrect,
        saved: true
      });
    } catch (postErr) {
      console.error('Error recording score to UserComponent:', postErr.message);
      return res.json({
        message: 'Game Over!',
        finalScore,
        correct: isCorrect,
        saved: false,
        warning: 'Failed to persist score to user database'
      });
    }
  }

  const nextQuestion = session.questions[session.currentQuestionIdx];
  res.json({
    correct: isCorrect,
    nextQuestion: {
      id: nextQuestion.id,
      prompt: nextQuestion.prompt,
      options: nextQuestion.options
    }
  });
});

app.get('/score', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId, 10) || 1;
    const login = await axios.post(`${USER_SERVICE_URL}/users/login`, { username: `player_${userId}` });
    const response = await axios.get(`${USER_SERVICE_URL}/users/${userId}/score`, {
      headers: { Authorization: `Bearer ${login.data.token}` }
    });
    res.json(response.data);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Failed to retrieve score' });
  }
});

module.exports = app;
