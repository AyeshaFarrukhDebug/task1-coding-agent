const assert = require('assert');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function run() {
  console.log('Running QuestionComponent Integration Tests...');
  await db.init();
  await require('../../user-component/db').init();

  const loginResponse = await request(require('../../user-component/app'))
    .post('/users/login')
    .send({ username: 'admin', password: 'password123' });

  const adminToken = loginResponse.body.token;

  const created = await request(app)
    .post('/questions')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      prompt: 'What is 2/2?',
      options: ['1', '2', '3', '4'],
      answer: '1'
    });

  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.prompt, 'What is 2/2?');

  const unauthorized = await request(app)
    .post('/questions')
    .send({
      prompt: 'Blocked question',
      options: ['a'],
      answer: 'a'
    });
  assert.strictEqual(unauthorized.status, 401);

  console.log('✓ Integration Tests Passed!');
}

run().catch((err) => {
  console.error('✗ Integration Tests Failed:', err);
  process.exit(1);
});
