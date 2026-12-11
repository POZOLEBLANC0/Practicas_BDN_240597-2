const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isPriv=['superadmin','admin','support'].includes(req.user.role);
  const params=[]; let where='';
  if(!isPriv){ params.push(req.user.sub); where='WHERE "user_ID"=$1'; }
  const total=await query(`SELECT COUNT(*)::int total FROM tbd_user_payment_methods ${where}`,params);
  const data=await query(`SELECT * FROM tbd_user_payment_methods ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset]);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id]);
  if(!r.rows[0]) throw new ApiError(404,'Método de pago no encontrado');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  res.json(r.rows[0]);
}));

const schema=z.object({user_ID:z.coerce.number().int().optional(), payment_method_type_ID:z.coerce.number().int(), provider:z.string().min(1), provider_method_ref:z.string().min(1), label:z.string().nullable().optional(), last_four:z.string().length(4).nullable().optional(), is_default:z.boolean().optional(), status:z.boolean().optional()});
router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const userId=(['superadmin','admin'].includes(req.user.role)&&b.user_ID)?b.user_ID:req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query(`INSERT INTO tbd_user_payment_methods ("user_ID","payment_method_type_ID","provider","provider_method_ref","label","last_four","is_default","status") VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[userId,b.payment_method_type_ID,b.provider,b.provider_method_ref,b.label??null,b.last_four??null,b.is_default??false,b.status??true])).rows[0]);
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id])).rows[0];
  if(!cur) throw new ApiError(404,'No encontrado');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const b=schema.partial().parse(req.body); const keys=Object.keys(b).filter(k=>k!=='user_ID');
  if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query(`UPDATE tbd_user_payment_methods SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  res.json(row);
}));

router.delete('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id])).rows[0];
  if(!cur) throw new ApiError(404,'No encontrado');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  await withRequestContext(ctx, async(c)=> { await c.query('DELETE FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id]); });
  res.status(204).send();
}));

module.exports = router;
