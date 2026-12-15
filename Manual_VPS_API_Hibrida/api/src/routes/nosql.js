const express = require('express');
const { z } = require('zod');
const { ObjectId } = require('mongodb');
const { query } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

async function ensureUser(uid){ const r=await query('SELECT "ID" FROM tb_users WHERE "ID"=$1',[uid]); if(!r.rows[0]) throw new ApiError(404,'Usuario no encontrado'); return r.rows[0]; }
async function ensureProduct(pid){ const r=await query('SELECT "ID" FROM tb_products WHERE "ID"=$1',[pid]); if(!r.rows[0]) throw new ApiError(404,'Producto no encontrado'); return r.rows[0]; }
async function ensureOrder(oid){ const r=await query('SELECT "ID","seller_ID" FROM tb_buyer_orders WHERE "ID"=$1',[oid]); if(!r.rows[0]) throw new ApiError(404,'Pedido no encontrado'); return r.rows[0]; }
function oid(id){ try { return new ObjectId(String(id)); } catch { throw new ApiError(400,'ID invÃ¡lido'); } }
function canSelfOr(req, uid, roles){ if(roles.includes(req.user.role)) return true; if(String(req.user.sub)===String(uid)) return true; throw new ApiError(403,'No tienes permisos'); }

// ---- Addresses (col_users_adress) ----
const addrSchema = z.object({
  id_people: z.coerce.number().int().min(1),
  nombre_completo: z.string().min(3).max(120),
  calle: z.string().min(3).max(150),
  numero_exterior: z.string().min(1).max(10),
  numero_interior: z.string().max(10).nullable().optional(),
  colonia: z.string().min(2).max(100),
  ciudad: z.string().min(2).max(80),
  estado: z.string().min(2).max(80),
  codigo_postal: z.string().regex(/^[0-9]{5}$/),
  pais: z.string().regex(/^[A-Z]{2,3}$/),
  tipo_direccion: z.enum(['domicilio','entrega','facturacion','oficina']),
  activa: z.boolean().optional(),
  origen_sql: z.string().max(120).optional()
});

router.get('/users/:uid/addresses', requireAuth, asyncHandler(async (req,res)=>{
  await ensureUser(req.params.uid);
  canSelfOr(req, req.params.uid, ['superadmin','admin','support']);
  const {page,limit,offset}=parsePagination(req);
  const filter={id_user:Number(req.params.uid)};
  const total=await col('col_users_adress').countDocuments(filter);
  const data=await col('col_users_adress').find(filter).sort({_id:-1}).skip(offset).limit(limit).toArray();
  res.json({data,page,limit,total});
}));

router.post('/users/:uid/addresses', requireAuth, asyncHandler(async (req,res)=>{
  await ensureUser(req.params.uid);
  canSelfOr(req, req.params.uid, ['superadmin','admin']);
  const b=addrSchema.parse(req.body);
  const now=new Date();
  const doc={...b, id_user:Number(req.params.uid), numero_interior:b.numero_interior??null, activa:b.activa??true, fecha_creacion:now, fecha_actualizacion:now, origen_sql:b.origen_sql||'tb_user_addresses'};
  const r=await col('col_users_adress').insertOne(doc);
  res.status(201).json({_id:r.insertedId,...doc});
}));

router.get('/users/:uid/addresses/:id', requireAuth, asyncHandler(async (req,res)=>{
  await ensureUser(req.params.uid);
  canSelfOr(req, req.params.uid, ['superadmin','admin','support']);
  const doc=await col('col_users_adress').findOne({_id:oid(req.params.id), id_user:Number(req.params.uid)});
  if(!doc) throw new ApiError(404,'DirecciÃ³n no encontrada');
  res.json(doc);
}));

router.patch('/users/:uid/addresses/:id', requireAuth, asyncHandler(async (req,res)=>{
  await ensureUser(req.params.uid);
  canSelfOr(req, req.params.uid, ['superadmin','admin']);
  const allowed=['id_people','nombre_completo','calle','numero_exterior','numero_interior','colonia','ciudad','estado','codigo_postal','pais','tipo_direccion','activa','origen_sql'];
  const set={};
  for(const k of allowed) if(req.body[k]!==undefined) set[k]=req.body[k];
  if(!Object.keys(set).length) throw new ApiError(400,'Sin campos');
  set.fecha_actualizacion=new Date();
  const r=await col('col_users_adress').findOneAndUpdate({_id:oid(req.params.id), id_user:Number(req.params.uid)}, {$set:set}, {returnDocument:'after'});
  if(!r) throw new ApiError(404,'DirecciÃ³n no encontrada');
  res.json(r);
}));

router.delete('/users/:uid/addresses/:id', requireAuth, asyncHandler(async (req,res)=>{
  await ensureUser(req.params.uid);
  canSelfOr(req, req.params.uid, ['superadmin','admin']);
  const r=await col('col_users_adress').deleteOne({_id:oid(req.params.id), id_user:Number(req.params.uid)});
  if(!r.deletedCount) throw new ApiError(404,'DirecciÃ³n no encontrada');
  res.status(204).send();
}));

// ---- Reviews (col_products_reviews) ----
const reviewSchema=z.object({
  id_user:z.coerce.number().int().min(1),
  id_people:z.coerce.number().int().min(1),
  titulo:z.string().min(3).max(100).optional(),
  rating:z.coerce.number().int().min(1).max(5),
  comentario:z.string().min(5).max(1000),
  estado_moderacion:z.enum(['pendiente','aprobado','rechazado']).optional(),
  activo:z.boolean().optional(),
  origen_sql:z.string().max(120).optional()
});

router.get('/products/:pid/reviews', asyncHandler(async (req,res)=>{
  await ensureProduct(req.params.pid);
  const {page,limit,offset}=parsePagination(req);
  const filter={id_product:Number(req.params.pid)};
  const total=await col('col_products_reviews').countDocuments(filter);
  const data=await col('col_products_reviews').find(filter).sort({_id:-1}).skip(offset).limit(limit).toArray();
  res.json({data,page,limit,total});
}));

router.post('/products/:pid/reviews', requireAuth, asyncHandler(async (req,res)=>{
  await ensureProduct(req.params.pid);
  const b=reviewSchema.parse(req.body);
  await ensureUser(b.id_user);
  if(!['superadmin','admin','support'].includes(req.user.role) && String(req.user.sub)!==String(b.id_user)) throw new ApiError(403,'Solo puedes crear resenas propias');
  // Validar compra y entrega para buyer/common_user
  if (!['superadmin','admin','support'].includes(req.user.role)) {
    const bought = await query(
      `SELECT o."ID" FROM tb_buyer_orders o JOIN tbd_order_items oi ON oi."seller_order_ID"=o."ID"
       WHERE o."seller_ID"=$1 AND oi."product_ID"=$2 ORDER BY o."ID" DESC LIMIT 10`,
      [b.id_user, req.params.pid]
    );
    if (!bought.rows.length) throw new ApiError(403, 'Solo puedes resenar productos que hayas comprado');
    const delivered = await query(
      `SELECT o."ID" FROM tb_buyer_orders o JOIN tbd_order_items oi ON oi."seller_order_ID"=o."ID"
       WHERE o."seller_ID"=$1 AND oi."product_ID"=$2 AND LOWER(o."fulfillment_status")='delivered' LIMIT 1`,
      [b.id_user, req.params.pid]
    );
    if (!delivered.rows.length) throw new ApiError(409, 'Solo puedes resenar productos que ya hayas recibido (pedido entregado)');
  }
  const now=new Date();
  const doc={id_product:Number(req.params.pid), id_user:Number(b.id_user), id_people:Number(b.id_people), titulo:b.titulo||'Resena', rating:b.rating, comentario:b.comentario, estado_moderacion:b.estado_moderacion||'pendiente', fecha:now, activo:b.activo??true, origen_sql:b.origen_sql||'tb_products'};
  const r=await col('col_products_reviews').insertOne(doc);
  res.status(201).json({_id:r.insertedId,...doc});
}));

router.get('/products/:pid/reviews/:id', asyncHandler(async (req,res)=>{
  await ensureProduct(req.params.pid);
  const doc=await col('col_products_reviews').findOne({_id:oid(req.params.id), id_product:Number(req.params.pid)});
  if(!doc) throw new ApiError(404,'ReseÃ±a no encontrada'); res.json(doc);
}));

router.patch('/products/:pid/reviews/:id', requireAuth, asyncHandler(async (req,res)=>{
  await ensureProduct(req.params.pid);
  const cur=await col('col_products_reviews').findOne({_id:oid(req.params.id), id_product:Number(req.params.pid)});
  if(!cur) throw new ApiError(404,'ReseÃ±a no encontrada');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(req.user.sub)!==String(cur.id_user)) throw new ApiError(403,'Solo puedes editar tus reseÃ±as');
  const allowed=['titulo','rating','comentario','estado_moderacion','activo']; const set={};
  for(const k of allowed) if(req.body[k]!==undefined) set[k]=req.body[k];
  if(set.rating!==undefined){ const n=Number(set.rating); if(!(n>=1&&n<=5)) throw new ApiError(422,'rating debe ser 1-5'); set.rating=n; }
  if(!Object.keys(set).length) throw new ApiError(400,'Sin campos');
  const r=await col('col_products_reviews').findOneAndUpdate({_id:cur._id},{$set:set},{returnDocument:'after'});
  res.json(r);
}));

router.delete('/products/:pid/reviews/:id', requireAuth, asyncHandler(async (req,res)=>{
  await ensureProduct(req.params.pid);
  const cur=await col('col_products_reviews').findOne({_id:oid(req.params.id), id_product:Number(req.params.pid)});
  if(!cur) throw new ApiError(404,'ReseÃ±a no encontrada');
  if(!['superadmin','admin'].includes(req.user.role) && String(req.user.sub)!==String(cur.id_user)) throw new ApiError(403,'Solo puedes eliminar tus reseÃ±as');
  await col('col_products_reviews').deleteOne({_id:cur._id});
  res.status(204).send();
}));

// ---- Shipment tracking (col_shipment_tracking) ----
const trackingSchema=z.object({
  id_user:z.coerce.number().int().min(1),
  id_people:z.coerce.number().int().min(1),
  tracking_number:z.string().min(6).max(60),
  paqueteria:z.string().min(2).max(80),
  estado:z.enum(['pendiente','en_transito','entregado','devuelto','cancelado']),
  fecha_envio:z.coerce.date(),
  fecha_entrega:z.coerce.date().nullable().optional(),
  historial:z.array(z.object({fecha:z.coerce.date(), estado:z.string().min(3).max(30), descripcion:z.string().min(3).max(200), ubicacion:z.string().max(100).optional()})).min(1),
  direccion_entrega:z.object({ciudad:z.string().min(2).max(80), estado:z.string().min(2).max(80), codigo_postal:z.string().regex(/^[0-9]{5}$/), pais:z.string().regex(/^[A-Z]{2,3}$/)}),
  observaciones:z.string().max(300).optional(),
  origen_sql:z.string().max(120).optional()
});

router.get('/orders/:oid/tracking', requireAuth, asyncHandler(async (req,res)=>{
  await ensureOrder(req.params.oid);
  const data=await col('col_shipment_tracking').find({id_order:Number(req.params.oid)}).sort({_id:-1}).toArray();
  res.json({data,total:data.length});
}));

router.post('/orders/:oid/tracking', requireAuth, requireRole('superadmin','admin','seller','support'), asyncHandler(async (req,res)=>{
  await ensureOrder(req.params.oid);
  const b=trackingSchema.parse(req.body);
  await ensureUser(b.id_user);
  const doc={...b, id_order:Number(req.params.oid), fecha_entrega:b.fecha_entrega??null, origen_sql:b.origen_sql||'tb_shipments'};
  const r=await col('col_shipment_tracking').insertOne(doc);
  res.status(201).json({_id:r.insertedId,...doc});
}));

router.patch('/orders/:oid/tracking/:id', requireAuth, requireRole('superadmin','admin','seller','support'), asyncHandler(async (req,res)=>{
  await ensureOrder(req.params.oid);
  const cur=await col('col_shipment_tracking').findOne({_id:oid(req.params.id), id_order:Number(req.params.oid)});
  if(!cur) throw new ApiError(404,'Tracking no encontrado');
  if(req.body.event){
    const ev=z.object({fecha:z.coerce.date().optional(), estado:z.string().min(3).max(30), descripcion:z.string().min(3).max(200), ubicacion:z.string().max(100).optional()}).parse(req.body.event);
    ev.fecha = ev.fecha || new Date();
    const r=await col('col_shipment_tracking').findOneAndUpdate({_id:cur._id},{$push:{historial:ev}, $set:{estado:ev.estado}}, {returnDocument:'after'});
    return res.json(r);
  }
  const allowed=['tracking_number','paqueteria','estado','fecha_envio','fecha_entrega','direccion_entrega','observaciones'];
  const set={}; for(const k of allowed) if(req.body[k]!==undefined) set[k]=req.body[k];
  if(!Object.keys(set).length) throw new ApiError(400,'Sin campos');
  const r=await col('col_shipment_tracking').findOneAndUpdate({_id:cur._id},{$set:set},{returnDocument:'after'});
  res.json(r);
}));

router.delete('/orders/:oid/tracking/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  await ensureOrder(req.params.oid);
  const r=await col('col_shipment_tracking').deleteOne({_id:oid(req.params.id), id_order:Number(req.params.oid)});
  if(!r.deletedCount) throw new ApiError(404,'Tracking no encontrado');
  res.status(204).send();
}));

module.exports = router;

