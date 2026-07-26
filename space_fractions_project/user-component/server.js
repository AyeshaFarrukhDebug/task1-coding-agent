const app = require('./app');
const db = require('./db');

const port = process.env.PORT || 3002;

async function start() {
  await db.init();
  app.listen(port, () => console.log(`UserComponent listening on port ${port}`));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start UserComponent:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
