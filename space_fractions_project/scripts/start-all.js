#!/usr/bin/env node
/**
 * Start all three microservices locally in one terminal (no Docker).
 * Usage: node scripts/start-all.js
 */
const { spawn } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const children = [];

function startService(name, cwd, extraEnv = {}, delayMs = 0) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const child = spawn('node', ['server.js'], {
        cwd,
        env: { ...process.env, ...extraEnv },
        stdio: 'inherit',
        shell: process.platform === 'win32'
      });
      child.on('error', (err) => {
        console.error(`Failed to start ${name}:`, err.message);
        shutdown(1);
      });
      children.push({ name, child });
      console.log(`Started ${name}`);
      resolve();
    }, delayMs);
  });
}

function shutdown(code = 0) {
  for (const { child } of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

async function main() {
  console.log('Starting Space Fractions microservices...\n');

  await startService('QuestionComponent', path.join(root, 'question-component'), { PORT: '3001' });
  await startService('UserComponent', path.join(root, 'user-component'), { PORT: '3002' }, 1500);
  await startService(
    'GameComponent',
    path.join(root, 'game-component'),
    {
      PORT: '3000',
      QUESTION_SERVICE_URL: 'http://localhost:3001',
      USER_SERVICE_URL: 'http://localhost:3002'
    },
    1500
  );

  console.log('\nAll services running. Press Ctrl+C to stop.');
  console.log('  http://localhost:3000/help');
  console.log('  http://localhost:3000/play?userId=1');
}

main().catch((err) => {
  console.error(err);
  shutdown(1);
});
