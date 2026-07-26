const assert = require('assert');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function run() {
  console.log('Running UserComponent Integration Tests...');
  await db.init();

  const login = await request(app).post('/users/login').send({ username: 'integration_user' });
  const token = login.body.token;

  const saved = await request(app)
    .post('/scores')
    .set('Authorization', `Bearer ${token}`)
    .send({ user_id: login.body.userId, score: 42 });

  assert.strictEqual(saved.status, 201);
  assert.strictEqual(saved.body.score, 42);

  const scoreLookup = await request(app)
    .get(`/users/${login.body.userId}/score`)
    .set('Authorization', `Bearer ${token}`);

  assert.strictEqual(scoreLookup.status, 200);
  assert.ok(scoreLookup.body.score >= 42);

  const blocked = await request(app).post('/scores').send({ user_id: 1, score: 10 });
  assert.strictEqual(blocked.status, 401);

  console.log('✓ Integration Tests Passed!');
}

run().catch((err) => {
  console.error('✗ Integration Tests Failed:', err);
  process.exit(1);
});
