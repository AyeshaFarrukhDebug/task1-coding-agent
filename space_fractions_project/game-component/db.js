const { Pool } = require('pg');

let pool = null;
let useMemory = true;

async function init() {
  if (!process.env.DATABASE_URL) {
    return;
  }

  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query('SELECT 1');
  useMemory = false;
}

async function saveGameState(gameState) {
  if (useMemory) {
    return { id: Date.now(), game_state: gameState };
  }

  const result = await pool.query(
    'INSERT INTO games (game_state) VALUES ($1::jsonb) RETURNING id, game_state',
    [JSON.stringify(gameState)]
  );
  return result.rows[0];
}

module.exports = {
  init,
  saveGameState,
  isUsingDatabase: () => !useMemory
};
