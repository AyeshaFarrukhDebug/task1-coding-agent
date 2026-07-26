const express = require('express');
const db = require('./db');
const { requireAuth, requireAdmin } = require('./auth');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'question-component', storage: db.isUsingDatabase() ? 'postgres' : 'memory' });
});

app.get('/questions', async (_req, res) => {
  try {
    const questions = await db.getAllQuestions();
    res.json(questions.map(({ id, prompt, options }) => ({ id, prompt, options })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load questions' });
  }
});

app.get('/questions/:id', async (req, res) => {
  try {
    const question = await db.getQuestionById(parseInt(req.params.id, 10));
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const { answer, ...publicQuestion } = question;
    res.json(publicQuestion);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load question' });
  }
});

app.post('/questions/check-answer', async (req, res) => {
  const { id, answer } = req.body;
  if (id === undefined || answer === undefined) {
    return res.status(400).json({ error: 'id and answer are required' });
  }

  try {
    const question = await db.getQuestionById(parseInt(id, 10));
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const correct =
      String(question.answer).trim().toLowerCase() === String(answer).trim().toLowerCase();
    res.json({ correct, expected: question.answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check answer' });
  }
});

app.post('/questions', requireAuth, requireAdmin, async (req, res) => {
  const { prompt, options, answer } = req.body;
  if (!prompt || !options || !answer) {
    return res.status(400).json({ error: 'prompt, options, and answer are required' });
  }

  try {
    const created = await db.createQuestion({ prompt, options, answer });
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create question' });
  }
});

module.exports = app;
