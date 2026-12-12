<<<<<<< HEAD
﻿const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total=await query('SELECT COUNT(*)::int total FROM tb_shipments',[],req.clientApp);
  const data=await query('SELECT * FROM tb_shipments ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset],req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_shipments WHERE "ID"=$1',[req.params.id],req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Envío no encontrado'); res.json(r.rows[0]);
}));

const schema=z.object({
  order_ID:z.coerce.number().int(),
  address_ID:z.coerce.number().int().nullable().optional(),
  carrier:z.string().nullable().optional(),
  tracking_number:z.string().nullable().optional(),
  status:z.boolean().optional(),
  delivery_type:z.enum(['home','pickup_point','reshipment']).optional(),
  delivered:z.boolean().optional(),
  delivery_notes:z.string().optional(),
});

router.post('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(
    'INSERT INTO tb_shipments ("order_ID","address_ID","carrier","tracking_number","status","creation_date","created_by") VALUES ($1,$2,$3,$4,$5,NOW(),$6) RETURNING *',
    [b.order_ID,b.address_ID??null,b.carrier??(b.delivery_type==='pickup_point'?'PUNTO-RECOLECCION':'PAQUETERIA'),b.tracking_number??`SHIP-${b.order_ID}-${Date.now()}`,b.status??true,`api:${req.clientApp}`]
  )).rows[0]);

  // mongo tracking
  try {
    const estado = b.delivered ? 'entregado' : (b.delivery_type==='pickup_point' ? 'en_punto_recoleccion' : 'en_transito');
    await col('col_shipment_tracking').insertOne({
      id_order:Number(b.order_ID), id_user:Number(req.user.sub), tracking_number: row.tracking_number,
      paqueteria: row.carrier || 'PAQUETERIA', estado,
      fecha_envio:new Date(), fecha_entrega: b.delivered ? new Date() : null,
      historial:[{fecha:new Date(), estado, descripcion: b.delivery_notes || (b.delivery_type==='pickup_point' ? 'Disponible en punto de recolección por ausencia en domicilio' : (b.delivery_type==='reshipment' ? 'Reenvío por garantía' : 'Envío creado')), ubicacion: b.delivery_type==='pickup_point' ? 'Punto de recolección' : 'Origen'}],
      direccion_entrega:{ciudad:'N/A',estado:'N/A',codigo_postal:'00000',pais:'MEX'}, observaciones:b.delivery_notes || null,
      origen_sql:'tb_shipments', request_id:req.requestId, actor_id:req.user.sub ?? null, actor_role:req.user.role
    });
  } catch(e){ /* best effort */ }
=======
const express=require('express'); const {z}=require('zod'); const {query,withRequestContext}=require('../services/pg');
const {asyncHandler,ApiError,parsePagination}=require('../utils/http'); const {requireAuth,requireRole}=require('../middleware/auth');
const router=express.Router();
router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const privileged=['superadmin','admin','support'].includes(req.user.role);
  const params=privileged?[]:[req.user.sub];
  const where=privileged?'':'WHERE o."seller_ID"=$1';
  const total=await query(
    `SELECT COUNT(*)::int total FROM tb_shipments s JOIN tb_buyer_orders o ON o."ID"=s."order_ID" ${where}`,
    params
  );
  const data=await query(
    `SELECT s.* FROM tb_shipments s JOIN tb_buyer_orders o ON o."ID"=s."order_ID" ${where}
     ORDER BY s."ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,
    [...params,limit,offset]
  );
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));
router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer'), asyncHandler(async (req,res)=>{
  const r=await query(
    `SELECT s.*, o."seller_ID" AS order_owner FROM tb_shipments s
     JOIN tb_buyer_orders o ON o."ID"=s."order_ID" WHERE s."ID"=$1`,
    [req.params.id]
  );
  if(!r.rows[0]) throw new ApiError(404,'Envío no encontrado');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].order_owner)!==String(req.user.sub)) {
    throw new ApiError(403,'No tienes permisos');
  }
  const {order_owner,...shipment}=r.rows[0];
  res.json(shipment);
}));
const schema=z.object({
  order_ID:z.coerce.number().int().positive(),
  address_ID:z.coerce.number().int().positive().nullable().optional(),
  carrier:z.string().max(50).nullable().optional(),
  tracking_number:z.string().max(100).nullable().optional(),
  status:z.boolean().optional(),
  shipment_status:z.enum(['created','in_transit','delivered','ready_for_pickup','picked_up','failed']).optional(),
  shipment_type:z.enum(['standard','replacement','pickup']).optional(),
});
router.post('/', requireAuth, requireRole('superadmin','admin','support','seller'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=> (await c.query('INSERT INTO tb_shipments ("order_ID","address_ID","carrier","tracking_number","status","shipment_status","shipment_type","created_by") VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',[b.order_ID,b.address_ID??null,b.carrier??null,b.tracking_number??null,b.status??true,b.shipment_status??'created',b.shipment_type??'standard',String(req.user.sub)])).rows[0]);
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=>{
    const cur=(await c.query('SELECT * FROM tb_shipments WHERE "ID"=$1',[req.params.id])).rows[0];
    if(!cur) throw new ApiError(404,'Envío no encontrado');
    const keys=['order_ID','address_ID','carrier','tracking_number','status'].filter(k=>b[k]!==undefined);
    const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
    let updated=cur;
    if(keys.length){ updated=(await c.query(`UPDATE tb_shipments SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]; }
    return updated;
  });

  // actualizar tracking mongo / marcar entregado o punto de recolección
  try {
    if(b.delivered || b.delivery_type || b.delivery_notes){
      const estado = b.delivered ? 'entregado' : (b.delivery_type==='pickup_point' ? 'en_punto_recoleccion' : 'en_transito');
      await col('col_shipment_tracking').updateOne(
        { tracking_number: row.tracking_number },
        { $set: { estado, fecha_entrega: b.delivered ? new Date() : null, updated_at: new Date() }, $push: { historial: { fecha:new Date(), estado, descripcion: b.delivery_notes || estado, ubicacion: b.delivery_type==='pickup_point' ? 'Punto de recolección' : 'Destino' } } },
        { upsert: false }
      );
      if (b.delivered) {
        await withAuditContext(ctx, async(c)=>{ await c.query("UPDATE tb_buyer_orders SET \"fulfillment_status\"='Delivered', \"last_update\"=NOW() WHERE \"ID\"=$1", [row.order_ID]); });
      }
    }
  } catch(e){ /* best effort */ }
  res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query('DELETE FROM tb_shipments WHERE "ID"=$1 RETURNING "ID"',[req.params.id])).rows[0]);
  if(!row) throw new ApiError(404,'Envío no encontrado'); res.status(204).send();
}));
module.exports = router;
