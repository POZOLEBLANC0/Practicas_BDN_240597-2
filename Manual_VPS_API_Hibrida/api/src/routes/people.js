const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total=await query('SELECT COUNT(*)::int total FROM tb_people',[],req.clientApp);
  const data=await query('SELECT * FROM tb_people ORDER BY "person_ID" DESC LIMIT $1 OFFSET $2',[limit,offset],req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_people WHERE "person_ID"=$1',[req.params.id],req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Persona no encontrada');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  res.json(r.rows[0]);
}));

const schema=z.object({
  user_ID:z.coerce.number().int().optional(), courtesy_title:z.string().max(20).optional().nullable(),
  given_names:z.string().min(1).max(150), family_names:z.string().min(1).max(150),
  birth_date:z.string().optional().nullable(), gender:z.enum(['Hombre','Mujer','Prefiero no decirlo']).optional(),
  country_code:z.string().max(2).optional().nullable(), phone:z.string().max(25).optional().nullable(), status:z.boolean().optional(),
});

router.post('/', requireAuth, asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body);
  const userId = (['superadmin','admin'].includes(req.user.role) && b.user_ID) ? b.user_ID : req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(
    `INSERT INTO tb_people ("user_ID","courtesy_title","given_names","family_names","birth_date","gender","country_code","phone","status") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [userId,b.courtesy_title??null,b.given_names,b.family_names,b.birth_date??null,b.gender??'Prefiero no decirlo',b.country_code??null,b.phone??null,b.status??true]
  )).rows[0]);
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tb_people WHERE "person_ID"=$1',[req.params.id],req.clientApp)).rows[0];
  if(!cur) throw new ApiError(404,'Persona no encontrada');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const b=schema.partial().parse(req.body); const keys=Object.keys(b).filter(k=>k!=='user_ID');
  if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(`UPDATE tb_people SET ${sets.join(', ')}, "last_update"=NOW() WHERE "person_ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query('DELETE FROM tb_people WHERE "person_ID"=$1 RETURNING "person_ID"',[req.params.id])).rows[0]);
  if(!row) throw new ApiError(404,'Persona no encontrada'); res.status(204).send();
}));

module.exports = router;
