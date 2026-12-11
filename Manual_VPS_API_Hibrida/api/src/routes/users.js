const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { hashPassword } = require('../utils/auth');

const router = express.Router();
const SAFE = '"ID","email","nick","creation_date","last_update","last_login","status"';

router.get('/', requireAuth, requireRole('superadmin','admin','support'), asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req);
  const q = req.query.q;
  const where = q ? `WHERE email ILIKE $1 OR nick ILIKE $1` : '';
  const params = q ? [`%${q}%`] : [];
  const total = await query(`SELECT COUNT(*)::int AS total FROM tb_users ${where}`, params);
  const data = await query(`SELECT ${SAFE} FROM tb_users ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`, [...params, limit, offset]);
  res.json({ data: data.rows, page, limit, total: total.rows[0].total });
}));

router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const isSelf = String(req.user.sub) === String(req.params.id);
  if (!isSelf && !['superadmin','admin','support'].includes(req.user.role)) throw new ApiError(403,'No tienes permisos');
  const { rows } = await query(`SELECT ${SAFE} FROM tb_users WHERE "ID"=$1`, [req.params.id]);
  if (!rows[0]) throw new ApiError(404,'Usuario no encontrado');
  res.json(rows[0]);
}));

const createSchema = z.object({ email:z.string().email(), nick:z.string().min(2), password:z.string().min(4), status:z.boolean().optional() });
router.post('/', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req, res) => {
  const body = createSchema.parse(req.body);
  const hashed = await hashPassword(body.password);
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const exists = await client.query('SELECT "ID" FROM tb_users WHERE email=$1 OR nick=$2', [body.email, body.nick]);
    if (exists.rows[0]) throw new ApiError(409,'Email o nick ya existe');
    const ins = await client.query(`INSERT INTO tb_users (email,nick,password,status) VALUES ($1,$2,$3,$4) RETURNING ${SAFE}`, [body.email, body.nick, hashed, body.status ?? true]);
    return ins.rows[0];
  });
  res.status(201).json(row);
}));

const patchSchema = z.object({ email:z.string().email().optional(), nick:z.string().min(2).optional(), password:z.string().min(4).optional(), status:z.boolean().optional() });
router.patch('/:id', requireAuth, asyncHandler(async (req, res) => {
  const isSelf = String(req.user.sub) === String(req.params.id);
  if (!isSelf && !['superadmin','admin','support'].includes(req.user.role)) throw new ApiError(403,'No tienes permisos');
  const body = patchSchema.parse(req.body);
  if (body.password) body.password = await hashPassword(body.password);
  const keys = Object.keys(body);
  if (!keys.length) throw new ApiError(400,'Sin campos para actualizar');
  // non-admin cannot change status
  if (body.status !== undefined && !['superadmin','admin'].includes(req.user.role)) throw new ApiError(403,'No puedes cambiar status');
  const sets = keys.map((k,i)=>`"${k}"=$${i+1}`);
  const vals = keys.map(k=>body[k]); vals.push(req.params.id);
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const r = await client.query(`UPDATE tb_users SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING ${SAFE}`, vals);
    return r.rows[0];
  });
  if (!row) throw new ApiError(404,'Usuario no encontrado');
  res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req, res) => {
  const ctx = { requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role };
  const row = await withRequestContext(ctx, async (client) => {
    const r = await client.query('DELETE FROM tb_users WHERE "ID"=$1 RETURNING "ID"', [req.params.id]);
    return r.rows[0];
  });
  if (!row) throw new ApiError(404,'Usuario no encontrado');
  res.status(204).send();
}));

module.exports = router;
