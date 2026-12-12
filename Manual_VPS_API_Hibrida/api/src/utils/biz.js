const { ApiError } = require('./http');

async function ensurePaymentMethodType(client, { code, description }) {
  const c = String(code || '').trim().toUpperCase();
  const found = await client.query('SELECT * FROM tbc_payment_methods_types WHERE UPPER(code)=$1 LIMIT 1', [c]);
  if (found.rows[0]) return found.rows[0];
  const ins = await client.query(
    'INSERT INTO tbc_payment_methods_types (code, description, status) VALUES ($1,$2,true) RETURNING *',
    [c, description || c]
  );
  return ins.rows[0];
}

async function getOrCreateBasePaymentMethod(client, { userId, name, description }) {
  const found = await client.query('SELECT * FROM tb_payment_methods WHERE "user_ID"=$1 AND LOWER(name)=LOWER($2) LIMIT 1', [userId, name]);
  if (found.rows[0]) return found.rows[0];
  const ins = await client.query(
    'INSERT INTO tb_payment_methods ("user_ID", name, description, status, creation_date, created_by) VALUES ($1,$2,$3,true,NOW(),$4) RETURNING *',
    [userId, name, description || null, 'api']
  );
  return ins.rows[0];
}

function mapFulfillment(input) {
  const v = String(input || '').trim().toLowerCase();
  if (!v) return 'Pending';
  if (['atendida','attended','aceptada','accepted'].includes(v)) return 'Attended';
  if (['no atendida por falta de inventario','no_atendida_falta_inventario','out_of_stock'].includes(v)) return 'No atendida por falta de inventario';
  const map = { pending:'Pending', accepted:'Accepted', preparing:'Preparing', sent:'Sent', delivered:'Delivered', canceled:'Canceled', cancelled:'Canceled', returned:'Returned' };
  return map[v] || input;
}

module.exports = { ensurePaymentMethodType, getOrCreateBasePaymentMethod, mapFulfillment };
