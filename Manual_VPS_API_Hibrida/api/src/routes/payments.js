const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isPrivileged=['superadmin','admin','support'].includes(req.user.role);
  const where=isPrivileged ? '' : 'WHERE o."seller_ID"=$1';
  const params=isPrivileged ? [] : [req.user.sub];
  const total = await query(
    `SELECT COUNT(*)::int total FROM tb_payments p JOIN tb_buyer_orders o ON o."ID"=p."order_ID" ${where}`,
    params
  );
  const data = await query(
    `SELECT p.* FROM tb_payments p JOIN tb_buyer_orders o ON o."ID"=p."order_ID" ${where}
     ORDER BY p."ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,
    [...params,limit,offset]
  );
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));
router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer'), asyncHandler(async (req,res)=>{
  const r=await query(
    `SELECT p.*, o."seller_ID" AS order_owner FROM tb_payments p
     JOIN tb_buyer_orders o ON o."ID"=p."order_ID" WHERE p."ID"=$1`,
    [req.params.id]
  );
  if(!r.rows[0]) throw new ApiError(404,'Pago no encontrado');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].order_owner)!==String(req.user.sub)) {
    throw new ApiError(403,'No tienes permisos');
  }
  const {order_owner, ...payment}=r.rows[0];
  res.json(payment);
}));
const schema=z.object({order_ID:z.coerce.number().int(), user_payment_method_ID:z.coerce.number().int().nullable().optional(), amount:z.coerce.number().nonnegative().optional(), status:z.boolean().optional()});
router.post('/', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query('INSERT INTO tb_payments ("order_ID","user_payment_method_ID","amount","status") VALUES ($1,$2,$3,$4) RETURNING *',[b.order_ID,b.user_payment_method_ID??null,b.amount??null,b.status??true])).rows[0]);
  res.status(201).json(row);
}));
router.patch('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const keys=Object.keys(b); if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query(`UPDATE tb_payments SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  if(!row) throw new ApiError(404,'Pago no encontrado'); res.json(row);
}));
router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query('DELETE FROM tb_payments WHERE "ID"=$1 RETURNING "ID"',[req.params.id])).rows[0]);
  if(!row) throw new ApiError(404,'Pago no encontrado'); res.status(204).send();
}));
module.exports = router;
