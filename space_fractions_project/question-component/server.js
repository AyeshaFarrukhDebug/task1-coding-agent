const app = require('./app');
const db = require('./db');

const port = process.env.PORT || 3001;

async function start() {
  await db.init();
  app.listen(port, () => console.log(`QuestionComponent listening on port ${port}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start QuestionComponent:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
