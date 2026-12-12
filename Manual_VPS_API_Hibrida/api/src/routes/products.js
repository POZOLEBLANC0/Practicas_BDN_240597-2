const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req);
<<<<<<< HEAD
  const { q, min, max, categoria, category_id, provider_id, status, in_stock } = req.query;
  const conds = [];
  const params = [];
  if (q) { params.push(`%${q}%`); params.push(`%${q}%`); conds.push(`(p."name" ILIKE $${params.length-1} OR p."description" ILIKE $${params.length})`); }
  if (min) { params.push(Number(min)); conds.push(`p."current_price" >= $${params.length}`); }
  if (max) { params.push(Number(max)); conds.push(`p."current_price" <= $${params.length}`); }
  if (status !== undefined) { params.push(String(status) === 'true' || String(status) === '1'); conds.push(`p."status" = $${params.length}`); }
  if (in_stock === 'true' || in_stock === '1') { conds.push(`p."current_stock" > 0`); }
  if (categoria) { params.push(String(categoria)); conds.push(`EXISTS (SELECT 1 FROM tbd_products_categorias pc JOIN tbc_categories c ON c."ID"=pc."category_ID" WHERE pc."product_ID"=p."ID" AND c."name" ILIKE $${params.length})`); }
  if (category_id) { params.push(Number(category_id)); conds.push(`EXISTS (SELECT 1 FROM tbd_products_categorias pc WHERE pc."product_ID"=p."ID" AND pc."category_ID"=$${params.length})`); }
  if (provider_id) { params.push(Number(provider_id)); conds.push(`EXISTS (SELECT 1 FROM tbd_products_users_providers pup WHERE pup."product_ID"=p."ID" AND pup."user_ID"=$${params.length})`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const total = await query(`SELECT COUNT(*)::int as total FROM tb_products p ${where}`, params, req.clientApp);
  params.push(limit); params.push(offset);
  const data = await query(`SELECT p.* FROM tb_products p ${where} ORDER BY p."ID" DESC LIMIT $${params.length-1} OFFSET $${params.length}`, params, req.clientApp);
=======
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
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
  res.json({ data: data.rows, page, limit, total: total.rows[0].total });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const r = await query('SELECT * FROM tb_products WHERE "ID"=$1', [req.params.id], req.clientApp);
  if (!r.rows[0]) throw new ApiError(404, 'Producto no encontrado');
  res.json(r.rows[0]);
}));

const schema = z.object({
  SKU: z.string().min(1).max(50),
  name: z.string().min(1).max(250),
  description: z.string().nullable().optional(),
  current_price: z.coerce.number().nonnegative().optional(),
  current_stock: z.coerce.number().int().min(0).optional(),
  status: z.boolean().optional(),
});

router.post('/', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  const body = schema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role, clientApp: req.clientApp };
  const row = await withAuditContext(ctx, async (client) => {
    const ins = await client.query(
      `INSERT INTO tb_products ("SKU","name","description","current_price","current_stock","status") VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [body.SKU, body.name, body.description ?? null, body.current_price ?? 0, body.current_stock ?? 0, body.status ?? true]
    );
    return ins.rows[0];
  });
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  const body = schema.partial().parse(req.body);
  const keys = Object.keys(body); if (!keys.length) throw new ApiError(400,'Sin campos');
  const sets = keys.map((k,i)=>`"${k}"=$${i+1}`);
  const vals = keys.map(k=>body[k]); vals.push(req.params.id);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role, clientApp: req.clientApp };
  const row = await withAuditContext(ctx, async (client) => {
    const up = await client.query(`UPDATE tb_products SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`, vals);
    return up.rows[0];
  });
  if (!row) throw new ApiError(404,'Producto no encontrado');
  res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin','seller'), asyncHandler(async (req, res) => {
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role, clientApp: req.clientApp };
  const row = await withAuditContext(ctx, async (client) => {
    const del = await client.query('DELETE FROM tb_products WHERE "ID"=$1 RETURNING "ID"', [req.params.id]);
    return del.rows[0];
  });
  if (!row) throw new ApiError(404,'Producto no encontrado');
  res.status(204).send();
}));

module.exports = router;
