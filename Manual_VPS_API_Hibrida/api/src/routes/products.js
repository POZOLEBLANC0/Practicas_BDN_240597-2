const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

async function assertProductOwnerOrRole(req, productId) {
  if (['superadmin','admin'].includes(req.user.role)) return true;
  if (req.user.role !== 'seller') throw new ApiError(403,'No tienes permisos');
  const { rows } = await query('SELECT 1 FROM tbd_products_users_providers WHERE "product_ID"=$1 AND "user_ID"=$2 LIMIT 1', [productId, req.user.sub]);
  if (!rows[0]) throw new ApiError(403,'Solo puedes editar tus propios productos');
  return true;
}

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req);
  const { category, minPrice, maxPrice, seller, q, available } = req.query;
  const params = []; const wh = [];
  if (q) { params.push(`%${q}%`); wh.push(`(p."name" ILIKE $${params.length} OR p."SKU" ILIKE $${params.length})`); }
  if (minPrice) { params.push(minPrice); wh.push(`p."current_price" >= $${params.length}`); }
  if (maxPrice) { params.push(maxPrice); wh.push(`p."current_price" <= $${params.length}`); }
  if (category) { params.push(category); wh.push(`EXISTS (SELECT 1 FROM tbd_products_categorias pc WHERE pc."product_ID"=p."ID" AND pc."category_ID"=$${params.length})`); }
  if (seller) { params.push(seller); wh.push(`EXISTS (SELECT 1 FROM tbd_products_users_providers up WHERE up."product_ID"=p."ID" AND up."user_ID"=$${params.length})`); }
  if (available === 'true') wh.push('p."status"=TRUE AND p."current_stock">0');
  const where = wh.length ? 'WHERE ' + wh.join(' AND ') : '';
  const total = await query(`SELECT COUNT(*)::int AS total FROM tb_products p ${where}`, params);
  const data = await query(`SELECT p.* FROM tb_products p ${where} ORDER BY p."ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`, [...params, limit, offset]);
  res.json({ data: data.rows, page, limit, total: total.rows[0].total });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM tb_products WHERE "ID"=$1', [req.params.id]);
  if (!rows[0]) throw new ApiError(404,'Producto no encontrado');
  res.json(rows[0]);
}));

const schema = z.object({
  SKU: z.string().min(1).optional(), name: z.string().min(1).optional(), description: z.string().nullable().optional(),
  current_price: z.coerce.number().nonnegative().optional(), current_stock: z.coerce.number().int().nonnegative().optional(), status: z.boolean().optional()
});

router.post('/', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  const body = schema.required({SKU:true,name:true}).parse(req.body);
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const ins = await client.query(`INSERT INTO tb_products ("SKU","name","description","current_price","current_stock","status") VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [body.SKU, body.name, body.description ?? null, body.current_price ?? 0, body.current_stock ?? 0, body.status ?? true]);
    const p = ins.rows[0];
    if (req.user.role === 'seller') {
      await client.query(`INSERT INTO tbd_products_users_providers ("user_ID","product_ID","type_ownership","status","avalaible_date") VALUES ($1,$2,'Owner',true,NOW()) ON CONFLICT DO NOTHING`, [req.user.sub, p.ID]);
    }
    return p;
  });
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  await assertProductOwnerOrRole(req, req.params.id);
  const body = schema.parse(req.body);
  const keys = Object.keys(body); if (!keys.length) throw new ApiError(400,'Sin campos');
  const sets = keys.map((k,i)=>`"${k}"=$${i+1}`);
  const vals = keys.map(k=>body[k]); vals.push(req.params.id);
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const r = await client.query(`UPDATE tb_products SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`, vals);
    return r.rows[0];
  });
  if (!row) throw new ApiError(404,'Producto no encontrado');
  res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  await assertProductOwnerOrRole(req, req.params.id);
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const r = await client.query('DELETE FROM tb_products WHERE "ID"=$1 RETURNING "ID"', [req.params.id]);
    return r.rows[0];
  });
  if (!row) throw new ApiError(404,'Producto no encontrado');
  res.status(204).send();
}));

module.exports = router;
