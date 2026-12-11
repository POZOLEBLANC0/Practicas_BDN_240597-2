const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

async function canAccessOrder(req, order){
  if (['superadmin','admin','support'].includes(req.user.role)) return true;
  return String(order.seller_ID) === String(req.user.sub);
}

router.get('/', requireAuth, asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isPriv = ['superadmin','admin','support'].includes(req.user.role);
  const params=[]; let where='';
  if(!isPriv){ params.push(req.user.sub); where='WHERE "seller_ID"=$1'; }
  const total = await query(`SELECT COUNT(*)::int total FROM tb_buyer_orders ${where}`, params);
  const data = await query(`SELECT * FROM tb_buyer_orders ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset]);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[req.params.id]);
  if(!r.rows[0]) throw new ApiError(404,'Pedido no encontrado');
  if(!canAccessOrder(req,r.rows[0])) throw new ApiError(403,'No tienes permisos');
  const items = await query('SELECT * FROM tbd_order_items WHERE "seller_order_ID"=$1 ORDER BY "ID"',[req.params.id]);
  res.json({...r.rows[0], items: items.rows});
}));

const createSchema = z.object({
  seller_ID: z.coerce.number().int(),
  subtotal: z.coerce.number().nonnegative().optional(),
  shipping_cost: z.coerce.number().nonnegative().optional(),
  fulfillment_status: z.enum(['Pending','Accepted','Preparing','Sent','Delivered','Canceled','Returned']).optional(),
  items: z.array(z.object({
    product_ID: z.coerce.number().int(),
    provider_ID: z.coerce.number().int(),
    product_name: z.string().min(1),
    quantity: z.coerce.number().int().min(1),
    unit_price: z.coerce.number().nonnegative(),
    subtotal: z.coerce.number().nonnegative().optional()
  })).min(1)
});

// POST /api/v1/orders - Híbrida: SQL (orden+items) + Mongo (tracking init) con mismo request_id
router.post('/', requireAuth, requireRole('superadmin','admin','buyer','seller'), asyncHandler(async (req,res)=>{
  const b=createSchema.parse(req.body);
  const ctx={requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role};
  const order = await withRequestContext(ctx, async(client)=>{
    const o = (await client.query(
      `INSERT INTO tb_buyer_orders ("seller_ID","subtotal","shipping_cost","fulfillment_status","status") VALUES ($1,$2,$3,$4,true) RETURNING *`,
      [b.seller_ID, b.subtotal ?? 0, b.shipping_cost ?? 0, b.fulfillment_status ?? 'Pending']
    )).rows[0];
    const items=[];
    for(const it of b.items){
      // tbd_order_items.subtotal es GENERATED ALWAYS en PostgreSQL migrado; no se inserta.
      const ins = (await client.query(
        `INSERT INTO tbd_order_items ("seller_order_ID","product_ID","provider_ID","product_name","quantity","unit_price") VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [o.ID, it.product_ID, it.provider_ID, it.product_name, it.quantity, it.unit_price]
      )).rows[0];
      items.push(ins);
    }
    return {...o, items};
  });

  try {
    const now = new Date();
    const tracking = {
      id_order: Number(order.ID),
      id_user: Number(req.user.sub || order.seller_ID),
      id_people: Number(req.user.sub || order.seller_ID),
      tracking_number: `TRK-${order.ID}-${Date.now()}`,
      paqueteria: 'Pendiente',
      estado: 'pendiente',
      fecha_envio: now,
      fecha_entrega: null,
      historial: [{fecha: now, estado:'pendiente', descripcion:'Pedido creado (init tracking)', ubicacion:'Sistema'}],
      direccion_entrega: {ciudad:'N/A', estado:'N/A', codigo_postal:'00000', pais:'MEX'},
      observaciones: 'Creado por API híbrida',
      origen_sql: 'tb_buyer_orders',
      request_id: req.requestId,
      actor_id: req.user.sub ?? null,
      actor_role: req.user.role
    };
    await col('col_shipment_tracking').insertOne(tracking);
    return res.status(201).json({ ...order, tracking_status: 'created', tracking });
  } catch (e) {
    console.error('[orders] mongo tracking init failed', e.message);
    return res.status(202).json({ ...order, tracking_status: 'pending_tracking', message: 'Orden creada en SQL; tracking pendiente por fallo en MongoDB', request_id: req.requestId });
  }
}));

const statusSchema = z.object({ fulfillment_status: z.enum(['Pending','Accepted','Preparing','Sent','Delivered','Canceled','Returned']), status: z.boolean().optional() });
router.patch('/:id/status', requireAuth, requireRole('superadmin','admin','seller','support'), asyncHandler(async (req,res)=>{
  const b=statusSchema.parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row = await withRequestContext(ctx, async(client)=>{
    const cur = (await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[req.params.id])).rows[0];
    if(!cur) throw new ApiError(404,'Pedido no encontrado');
    if(!['superadmin','admin','support'].includes(req.user.role) && String(cur.seller_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
    return (await client.query('UPDATE tb_buyer_orders SET "fulfillment_status"=$1, "status"=COALESCE($2,"status"), "last_update"=NOW() WHERE "ID"=$3 RETURNING *',[b.fulfillment_status, b.status ?? null, req.params.id])).rows[0];
  });
  res.json(row);
}));

module.exports = router;
