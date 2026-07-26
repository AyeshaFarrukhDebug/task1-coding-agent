const assert = require('assert');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function run() {
  console.log('Running UserComponent Unit Tests...');
  await db.init();

  const health = await request(app).get('/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.body.service, 'user-component');

  const login = await request(app).post('/users/login').send({ username: 'student1' });
  assert.strictEqual(login.status, 200);
  assert.ok(login.body.token);
  assert.strictEqual(login.body.username, 'student1');

  const scores = await request(app).get('/scores');
  assert.strictEqual(scores.status, 200);
  assert.ok(Array.isArray(scores.body));

  console.log('✓ Unit Tests Passed!');
}

run().catch((err) => {
  console.error('✗ Unit Tests Failed:', err);
  process.exit(1);
});
