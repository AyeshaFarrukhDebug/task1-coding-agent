const assert = require('assert');
const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function run() {
  console.log('Running GameComponent Unit Tests...');
  await db.init();

  const health = await request(app).get('/health');
  assert.strictEqual(health.status, 200);
  assert.strictEqual(health.body.service, 'game-component');

  const help = await request(app).get('/help');
  assert.strictEqual(help.status, 200);
  assert.ok(help.body.title);
  assert.ok(Array.isArray(help.body.instructions));

  console.log('✓ Unit Tests Passed!');
}

run().catch((err) => {
  console.error('✗ Unit Tests Failed:', err);
  process.exit(1);
});
