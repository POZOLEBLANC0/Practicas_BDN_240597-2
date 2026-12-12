const { Pool } = require('pg');
const { PG, PG_WEB, PG_MOBILE } = require('../config/env');

function makePool(cfg) {
  const p = new Pool({
    host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: cfg.database,
    max: 10, idleTimeoutMillis: 30000,
  });
  p.on('error', (err) => console.error('[pg] pool error', err.message));
  return p;
}

const pool = makePool(PG);
// Pools opcionales por cliente (si se configuran credenciales distintas)
const webPool = (PG_WEB.user && PG_WEB.user !== PG.user) ? makePool(PG_WEB) : pool;
const mobilePool = (PG_MOBILE.user && PG_MOBILE.user !== PG.user) ? makePool(PG_MOBILE) : pool;

function poolFor(clientApp) {
  return String(clientApp).toLowerCase() === 'mobile' ? mobilePool : webPool;
}

function dbRoleFor(clientApp) {
  return String(clientApp).toLowerCase() === 'mobile' ? (PG_MOBILE.role || 'app_mobile') : (PG_WEB.role || 'app_web');
}

async function query(text, params, clientApp = 'web') {
  return poolFor(clientApp).query(text, params);
}

async function withAuditContext(ctx, fn) {
  const clientApp = ctx.clientApp || (ctx.dbUser === 'app_mobile' ? 'mobile' : 'web');
  const p = poolFor(clientApp);
  const role = ctx.dbRole || dbRoleFor(clientApp);
  const client = await p.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.request_id', $1, true)", [String(ctx.requestId || '')]);
    await client.query("SELECT set_config('app.actor_id', $1, true)", [ctx.actorId == null ? '' : String(ctx.actorId)]);
    await client.query("SELECT set_config('app.actor_role', $1, true)", [String(ctx.actorRole || 'user_not_registered')]);
    // Nivel 1 (conexión BD): asumir rol técnico para que current_user/db_user sea AppWeb/AppMobile
    // Guardamos el rol efectivo en una GUC para evidencia.
    try {
      await client.query(`SET LOCAL ROLE ${identifier(role)}`);
      await client.query("SELECT set_config('app.db_user', $1, true)", [role]);
    } catch (e) {
      // fallback: intentar minúsculas
      const alt = String(role).toLowerCase();
      if (alt !== role) {
        await client.query(`SET LOCAL ROLE ${identifier(alt)}`);
        await client.query("SELECT set_config('app.db_user', $1, true)", [alt]);
      } else {
        throw e;
      }
    }
    const result = await fn(client, { dbRole: role, clientApp });
    await client.query('COMMIT');
    return result;
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw e;
  } finally {
    client.release();
  }
}

// Alias compat
const withRequestContext = withAuditContext;

function identifier(name) {
  // solo permite identificadores seguros (letras, numeros, guion bajo)
  const s = String(name || '');
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s)) throw new Error('Invalid role identifier: ' + s);
  return '"' + s + '"';
}

async function ping() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, withRequestContext, withAuditContext, ping, poolFor, dbRoleFor };
