const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total = await query('SELECT COUNT(*)::int total FROM tbc_categories');
  const data = await query('SELECT * FROM tbc_categories ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset]);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));
router.get('/:id', asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tbc_categories WHERE "ID"=$1',[req.params.id]);
  if(!r.rows[0]) throw new ApiError(404,'Categoría no encontrada');
  res.json(r.rows[0]);
}));
const schema=z.object({name:z.string().min(1), description:z.string().nullable().optional(), sup_id_category:z.coerce.number().int().nullable().optional(), status:z.boolean().optional()});
router.post('/', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query('INSERT INTO tbc_categories ("name","description","sup_id_category","status") VALUES ($1,$2,$3,$4) RETURNING *',[b.name,b.description??null,b.sup_id_category??null,b.status??true])).rows[0]);
  res.status(201).json(row);
}));
router.patch('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const keys=Object.keys(b); if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query(`UPDATE tbc_categories SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`, vals)).rows[0]);
  if(!row) throw new ApiError(404,'Categoría no encontrada'); res.json(row);
}));
router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query('DELETE FROM tbc_categories WHERE "ID"=$1 RETURNING "ID"',[req.params.id])).rows[0]);
  if(!row) throw new ApiError(404,'Categoría no encontrada'); res.status(204).send();
}));
module.exports = router;
