const { col } = require('../services/mongo');
const { query } = require('../services/pg');

const SENSITIVE = new Set(['password','token','authorization','cookie','set-cookie','provider_method_ref','card_number','pan']);

function redact(value) {
  if (value == null) return value;
  if (Array.isArray(value)) return value.map(redact);
  if (typeof value === 'object') {
    const out = {};
    for (const [k,v] of Object.entries(value)) {
      out[k] = SENSITIVE.has(k.toLowerCase()) ? '[REDACTED]' : redact(v);
    }
    return out;
  }
  if (typeof value === 'string' && value.length > 500) return value.slice(0, 500) + '...[truncated]';
  return value;
}

async function writeMongoLog(entry) {
  try {
    await col('col_logs').insertOne({
      fecha_hora: new Date(),
      operacion: entry.operacion || 'READ',
      usuario: String(entry.usuario || 'anonimo'),
      rol: String(entry.rol || 'not_registered'),
      ip: String(entry.ip || '-'),
      coleccion: String(entry.coleccion || 'api'),
      documento_id: String(entry.documento_id || '-'),
      descripcion: String(entry.descripcion || '').slice(0, 500),
      estado: entry.estado || 'exitoso',
      datos_anteriores: entry.datos_anteriores ?? null,
      datos_posteriores: entry.datos_posteriores ?? null,
      correlation_id: entry.request_id || null,
      request_id: entry.request_id || null,
      actor_id: entry.actor_id ?? null,
      actor_role: entry.actor_role || null,
      outcome: entry.outcome || (entry.estado === 'exitoso' ? 'success' : entry.estado === 'denegado' ? 'denied' : 'error'),
      http_status: entry.http_status ?? null,
      source: entry.source || 'api',
      duration_ms: entry.duration_ms ?? null,
    });
  } catch (e) {
    console.error('[audit] mongo log error:', e.message);
  }
}

async function writeSqlLog(entry) {
  try {
    await query(
      `INSERT INTO tb_logs (table_name, table_operation, db_user, operation_date, table_description, operation_status,
        request_id, actor_id, actor_role, record_id, ip, endpoint, http_status, before_data, after_data, outcome, source)
       VALUES ($1,$2,$3,NOW(),$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        String(entry.coleccion || 'api'),
        entry.operacion === 'CREATE' ? 'Create' : entry.operacion === 'UPDATE' ? 'Update' : entry.operacion === 'DELETE' ? 'Delete' : 'Read',
        String(entry.usuario || 'api'),
        String(entry.descripcion || '').slice(0, 1000),
        entry.estado === 'exitoso',
        entry.request_id || null,
        entry.actor_id ?? null,
        entry.actor_role || null,
        entry.documento_id ? String(entry.documento_id) : null,
        entry.ip || null,
        entry.endpoint || null,
        entry.http_status ?? null,
        entry.datos_anteriores ? JSON.stringify(entry.datos_anteriores) : null,
        entry.datos_posteriores ? JSON.stringify(entry.datos_posteriores) : null,
        entry.outcome || (entry.estado === 'exitoso' ? 'success' : entry.estado === 'denegado' ? 'denied' : 'error'),
        entry.source || 'api',
      ]
    );
  } catch (e) {
    console.error('[audit] sql log error:', e.message);
  }
}

async function logEvent(entry) {
  await Promise.all([writeMongoLog(entry), writeSqlLog(entry)]);
}

module.exports = { redact, logEvent };
