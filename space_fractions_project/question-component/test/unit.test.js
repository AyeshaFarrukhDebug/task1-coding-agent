const assert = require('assert');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function run() {
  console.log('Running QuestionComponent Unit Tests...');
  await db.init();

  const health = await request(app).get('/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.body.service, 'question-component');

  const questions = await request(app).get('/questions');
  assert.strictEqual(questions.status, 200);
  assert.ok(Array.isArray(questions.body));
  assert.ok(questions.body.length >= 3);
  assert.ok(!('answer' in questions.body[0]));

  const check = await request(app)
    .post('/questions/check-answer')
    .send({ id: 1, answer: '3/4' });
  assert.strictEqual(check.status, 200);
  assert.strictEqual(check.body.correct, true);

  console.log('✓ Unit Tests Passed!');
}

run().catch((err) => {
  console.error('✗ Unit Tests Failed:', err);
  process.exit(1);
});
