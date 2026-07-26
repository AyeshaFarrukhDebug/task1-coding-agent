#!/usr/bin/env node
/**
 * Quick smoke test for running services (local).
 * Usage: node scripts/verify-demo.js
 */
const http = require('http');

function request(method, url, body) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
          } catch (_err) {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForService(url, label, attempts = 20, delayMs = 500) {
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await request('GET', url);
      if (res.status >= 200 && res.status < 500) {
        return res;
      }
    } catch (_err) {
      // retry
    }
    if (i < attempts) {
      process.stdout.write(`Waiting for ${label} (${i}/${attempts})...\r`);
      await sleep(delayMs);
    }
  }
  throw new Error(`${label} is not responding at ${url}`);
}

async function main() {
  console.log('Verifying Space Fractions demo endpoints...\n');

  await waitForService('http://localhost:3000/help', 'GameComponent');
  await waitForService('http://localhost:3001/questions', 'QuestionComponent');
  await waitForService('http://localhost:3002/scores', 'UserComponent');
  console.log('All services are up.\n');

  const help = await request('GET', 'http://localhost:3000/help');
  console.log('GET /help ->', help.status, help.body?.title || help.body);

  const questions = await request('GET', 'http://localhost:3001/questions');
  console.log('GET /questions ->', questions.status, `(${Array.isArray(questions.body) ? questions.body.length : 0} questions)`);

  const play = await request('GET', 'http://localhost:3000/play?userId=1');
  console.log('GET /play ->', play.status, play.body?.sessionId ? `session ${play.body.sessionId}` : play.body);

  if (play.body?.sessionId) {
    const answer = await request('POST', 'http://localhost:3000/submit-answer', {
      sessionId: play.body.sessionId,
      answer: '3/4'
    });
    console.log('POST /submit-answer ->', answer.status, answer.body);
  }

  const scores = await request('GET', 'http://localhost:3002/scores');
  console.log('GET /scores ->', scores.status, `(${Array.isArray(scores.body) ? scores.body.length : 0} entries)`);

  console.log('\nDemo verification complete.');
}

main().catch((err) => {
  console.error('Demo verification failed:', err.message);
  console.error('Start services first: npm run start');
  process.exit(1);
});
