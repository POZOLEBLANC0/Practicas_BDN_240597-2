const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

const TRACKING_COL = 'col_shipment_tracking'; // nombre real en Mongo (guia: col_shipments_tracking)

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total=await query('SELECT COUNT(*)::int total FROM tb_shipments',[],req.clientApp);
  const data=await query('SELECT * FROM tb_shipments ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset],req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_shipments WHERE "ID"=$1',[req.params.id],req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Envio no encontrado');
  let tracking = null;
  try { tracking = await col(TRACKING_COL).findOne({ $or: [{ id_shipment_sql: Number(req.params.id) }, { tracking_number: r.rows[0].tracking_number }] }); } catch(_){}
  res.json({ ...r.rows[0], tracking_mongo: tracking });
}));

const schema=z.object({
  order_ID:z.coerce.number().int(),
  address_ID:z.coerce.number().int().nullable().optional(),
  carrier:z.string().nullable().optional(),
  tracking_number:z.string().nullable().optional(),
  status:z.boolean().optional(),
  delivery_type:z.enum(['home','pickup_point','reshipment','casa','punto_recoleccion','reenvio']).optional(),
  delivered:z.boolean().optional(),
  delivery_notes:z.string().optional(),
});

function normDeliveryType(v){
  const s = String(v||'home').toLowerCase();
  if (s==='casa') return 'home';
  if (s==='punto_recoleccion') return 'pickup_point';
  if (s==='reenvio') return 'reshipment';
  return s;
}

router.post('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const deliveryType = normDeliveryType(b.delivery_type);
  const row=await withAuditContext(ctx, async(c)=> (await c.query(
    'INSERT INTO tb_shipments ("order_ID","address_ID","carrier","tracking_number","status","creation_date","created_by") VALUES ($1,$2,$3,$4,$5,NOW(),$6) RETURNING *',
    [b.order_ID,b.address_ID??null,b.carrier??(deliveryType==='pickup_point'?'PUNTO-RECOLECCION':'PAQUETERIA'),b.tracking_number??`SHIP-${b.order_ID}-${Date.now()}`,b.status??true,`api:${req.clientApp}`]
  )).rows[0]);

  // mongo tracking (hibrido SQL + NoSQL, mismo identificador correlacionado)
  let trackingDoc = null;
  try {
    const estado = b.delivered ? 'entregado' : (deliveryType==='pickup_point' ? 'en_punto_recoleccion' : 'en_transito');
    trackingDoc = {
      id_shipment_sql: Number(row.ID),
      id_order:Number(b.order_ID), id_user:Number(req.user.sub), tracking_number: row.tracking_number,
      paqueteria: row.carrier || 'PAQUETERIA', estado,
      fecha_envio:new Date(), fecha_entrega: b.delivered ? new Date() : null,
      historial:[{fecha:new Date(), estado, descripcion: b.delivery_notes || (deliveryType==='pickup_point' ? 'Disponible en punto de recoleccion por ausencia en domicilio' : (deliveryType==='reshipment' ? 'Reenvio por garantia' : 'Envio creado')), ubicacion: deliveryType==='pickup_point' ? 'Punto de recoleccion' : 'Origen'}],
      direccion_entrega:{ciudad:'N/A',estado:'N/A',codigo_postal:'00000',pais:'MEX'}, observaciones:b.delivery_notes || null,
      origen_sql:'tb_shipments', request_id:req.requestId, actor_id:req.user.sub ?? null, actor_role:req.user.role,
      created_at: new Date(), updated_at: new Date()
    };
    const ins = await col(TRACKING_COL).insertOne(trackingDoc);
    trackingDoc._id = ins.insertedId;
  } catch(e){ /* best effort */ }
  res.status(201).json({ ...row, tracking_mongo: trackingDoc, correlation: { sql_shipment_id: row.ID, mongo_tracking_number: row.tracking_number, mongo_collection: TRACKING_COL } });
}));

async function markDelivered({ shipmentId, req, notes, deliveryType }) {
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=>{
    const cur=(await c.query('SELECT * FROM tb_shipments WHERE "ID"=$1',[shipmentId])).rows[0];
    if(!cur) throw new ApiError(404,'Envio no encontrado');
    const updated=(await c.query('UPDATE tb_shipments SET "status"=true, "last_update"=NOW() WHERE "ID"=$1 RETURNING *',[shipmentId])).rows[0];
    await c.query("UPDATE tb_buyer_orders SET \"fulfillment_status\"='Delivered', \"last_update\"=NOW() WHERE \"ID\"=$1", [cur.order_ID]);
    return updated;
  });

  let tracking = null;
  try {
    const estado = 'entregado';
    const ev = { fecha:new Date(), estado, descripcion: notes || 'Entrega confirmada', ubicacion: deliveryType === 'pickup_point' ? 'Punto de recoleccion' : 'Domicilio del cliente' };
    await col(TRACKING_COL).updateOne(
      { $or: [{ id_shipment_sql: Number(row.ID) }, { tracking_number: row.tracking_number }] },
      { $set: { estado, fecha_entrega: new Date(), updated_at: new Date(), delivered: true }, $push: { historial: ev } },
      { upsert: false }
    );
    tracking = await col(TRACKING_COL).findOne({ $or: [{ id_shipment_sql: Number(row.ID) }, { tracking_number: row.tracking_number }] });
  } catch(e){ /* best effort */ }
  return { ...row, delivery_status: 'delivered', tracking_mongo: tracking };
}

// Guia Actividad 11: simular/marcar entrega
router.patch('/:id/deliver', requireAuth, requireRole('superadmin','admin','support','seller'), asyncHandler(async (req,res)=>{
  const body = z.object({ delivery_notes: z.string().optional(), notes: z.string().optional(), delivery_type: z.string().optional() }).parse(req.body || {});
  const result = await markDelivered({ shipmentId: req.params.id, req, notes: body.delivery_notes || body.notes, deliveryType: normDeliveryType(body.delivery_type) });
  res.json(result);
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=>{
    const cur=(await c.query('SELECT * FROM tb_shipments WHERE "ID"=$1',[req.params.id])).rows[0];
    if(!cur) throw new ApiError(404,'Envio no encontrado');
    const keys=['order_ID','address_ID','carrier','tracking_number','status'].filter(k=>b[k]!==undefined);
    const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
    let updated=cur;
    if(keys.length){ updated=(await c.query(`UPDATE tb_shipments SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]; }
    return updated;
  });

  // actualizar tracking mongo / marcar entregado o punto de recoleccion
  try {
    const deliveryType = normDeliveryType(b.delivery_type);
    if(b.delivered || b.delivery_type || b.delivery_notes){
      const estado = b.delivered ? 'entregado' : (deliveryType==='pickup_point' ? 'en_punto_recoleccion' : 'en_transito');
      await col(TRACKING_COL).updateOne(
        { $or: [{ id_shipment_sql: Number(row.ID) }, { tracking_number: row.tracking_number }] },
        { $set: { estado, fecha_entrega: b.delivered ? new Date() : null, updated_at: new Date() }, $push: { historial: { fecha:new Date(), estado, descripcion: b.delivery_notes || estado, ubicacion: deliveryType==='pickup_point' ? 'Punto de recoleccion' : 'Destino' } } },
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
  if(!row) throw new ApiError(404,'Envio no encontrado'); res.status(204).send();
}));
module.exports = router;
