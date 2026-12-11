const { Pool } = require('pg');
const { PG } = require('../config/env');

const pool = new Pool({
  host: PG.host, port: PG.port, user: PG.user, password: PG.password, database: PG.database,
  max: 10, idleTimeoutMillis: 30000,
});

pool.on('error', (err) => console.error('[pg] pool error', err.message));

async function query(text, params) {
  return pool.query(text, params);
}

async function withRequestContext(ctx, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.request_id', $1, true)", [String(ctx.requestId || '')]);
    await client.query("SELECT set_config('app.actor_id', $1, true)", [ctx.actorId == null ? '' : String(ctx.actorId)]);
    await client.query("SELECT set_config('app.actor_role', $1, true)", [String(ctx.actorRole || 'not_registered')]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw e;
  } finally {
    client.release();
  }
}

async function ping() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, withRequestContext, ping };
