const assert = require('assert');
const axios = require('axios');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

const originalGet = axios.get;
const originalPost = axios.post;

async function run() {
  console.log('Running GameComponent Integration Tests...');
  await db.init();

  axios.get = async (url) => {
    if (url.endsWith('/questions')) {
      return {
        data: [
          { id: 1, prompt: 'What is 1/2 + 1/4?', options: ['2/6', '3/4', '1/4', '3/6'] },
          { id: 2, prompt: 'What is 3/4 - 1/2?', options: ['1/4', '2/4', '2/2', '1/2'] }
        ]
      };
    }
    throw new Error(`Unexpected GET ${url}`);
  };

  axios.post = async (url, body, config) => {
    if (url.endsWith('/questions/check-answer')) {
      const expected = { 1: '3/4', 2: '1/4' };
      return { data: { correct: expected[body.id] === body.answer } };
    }
    if (url.endsWith('/users/login')) {
      return { data: { token: 'test-token', userId: body.username === 'player_1' ? 1 : 99 } };
    }
    if (url.endsWith('/scores')) {
      assert.ok(config.headers.Authorization);
      return { data: { id: 1, user_id: body.user_id, score: body.score } };
    }
    throw new Error(`Unexpected POST ${url}`);
  };

  const started = await request(app).get('/play?userId=1');
  assert.strictEqual(started.status, 200);
  assert.ok(started.body.sessionId);

  const answered = await request(app)
    .post('/submit-answer')
    .send({ sessionId: started.body.sessionId, answer: '3/4' });
  assert.strictEqual(answered.status, 200);
  assert.strictEqual(answered.body.correct, true);
  assert.ok(answered.body.nextQuestion);

  axios.get = originalGet;
  axios.post = originalPost;

  console.log('✓ Integration Tests Passed!');
}

run().catch((err) => {
  axios.get = originalGet;
  axios.post = originalPost;
  console.error('✗ Integration Tests Failed:', err);
  process.exit(1);
});
