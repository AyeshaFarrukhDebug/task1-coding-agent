const { Pool } = require('pg');

const DEFAULT_QUESTIONS = [
  {
    id: 1,
    prompt: 'What is 1/2 + 1/4?',
    options: ['2/6', '3/4', '1/4', '3/6'],
    answer: '3/4'
  },
  {
    id: 2,
    prompt: 'What is 3/4 - 1/2?',
    options: ['1/4', '2/4', '2/2', '1/2'],
    answer: '1/4'
  },
  {
    id: 3,
    prompt: 'What is 1/3 * 3/5?',
    options: ['3/15', '4/8', '1/5', '3/8'],
    answer: '1/5'
  }
];

let pool = null;
let useMemory = true;
let memoryQuestions = DEFAULT_QUESTIONS.map((q) => ({ ...q }));

function mapRow(row) {
  return {
    id: row.id,
    prompt: row.prompt,
    options: typeof row.options === 'string' ? JSON.parse(row.options) : row.options,
    answer: row.answer
  };
}

async function init() {
  if (!process.env.DATABASE_URL) {
    return;
  }

  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('SELECT 1');
  useMemory = false;

  const count = await pool.query('SELECT COUNT(*)::int AS count FROM questions');
  if (count.rows[0].count === 0) {
    for (const question of DEFAULT_QUESTIONS) {
      await pool.query(
        'INSERT INTO questions (prompt, options, answer) VALUES ($1, $2::jsonb, $3)',
        [question.prompt, JSON.stringify(question.options), question.answer]
      );
    }
  }
}

async function getAllQuestions() {
  if (useMemory) {
    return memoryQuestions.map((q) => ({ ...q, options: [...q.options] }));
  }

  const result = await pool.query('SELECT id, prompt, options, answer FROM questions ORDER BY id');
  return result.rows.map(mapRow);
}

async function getQuestionById(id) {
  if (useMemory) {
    const question = memoryQuestions.find((q) => q.id === id);
    return question ? { ...question, options: [...question.options] } : null;
  }

  const result = await pool.query(
    'SELECT id, prompt, options, answer FROM questions WHERE id = $1',
    [id]
  );
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

async function createQuestion({ prompt, options, answer }) {
  if (useMemory) {
    const newQuestion = {
      id: memoryQuestions.length + 1,
      prompt,
      options,
      answer
    };
    memoryQuestions.push(newQuestion);
    return { ...newQuestion, options: [...options] };
  }

  const result = await pool.query(
    'INSERT INTO questions (prompt, options, answer) VALUES ($1, $2::jsonb, $3) RETURNING id, prompt, options, answer',
    [prompt, JSON.stringify(options), answer]
  );
  return mapRow(result.rows[0]);
}

module.exports = {
  init,
  getAllQuestions,
  getQuestionById,
  createQuestion,
  isUsingDatabase: () => !useMemory
};
