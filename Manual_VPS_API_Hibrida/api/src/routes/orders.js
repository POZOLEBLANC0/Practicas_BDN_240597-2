const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
<<<<<<< HEAD
const { mapFulfillment } = require('../utils/biz');
=======
const { createOrder } = require('../services/orderService');
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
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
  const total = await query(`SELECT COUNT(*)::int total FROM tb_buyer_orders ${where}`, params, req.clientApp);
  const data = await query(`SELECT * FROM tb_buyer_orders ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset], req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
  }));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Pedido no encontrado');
  if(!canAccessOrder(req,r.rows[0])) throw new ApiError(403,'No tienes permisos');
  const items = await query('SELECT * FROM tbd_order_items WHERE "seller_order_ID"=$1 ORDER BY "ID"',[req.params.id], req.clientApp);
  res.json({...r.rows[0], items: items.rows});
  }));

const createSchema = z.object({
<<<<<<< HEAD
  seller_ID: z.coerce.number().int().optional(), // en este esquema representa el usuario comprador/owner de la orden
  user_id: z.coerce.number().int().optional(),
  cart_id: z.coerce.number().int().optional(),
  subtotal: z.coerce.number().nonnegative().optional(),
  shipping_cost: z.coerce.number().nonnegative().optional(),
  fulfillment_status: z.string().optional(),
  address_id: z.coerce.number().int().optional(),
  payment_method_type: z.string().optional(),
  coupon_code: z.string().optional(),
  items: z.array(z.object({
    product_ID: z.coerce.number().int(),
    provider_ID: z.coerce.number().int().optional(),
    product_name: z.string().min(1).optional(),
    quantity: z.coerce.number().int().min(1),
    unit_price: z.coerce.number().nonnegative().optional(),
    subtotal: z.coerce.number().nonnegative().optional()
  })).optional()
=======
  seller_ID: z.coerce.number().int().positive().optional(),
  shipping_cost: z.coerce.number().nonnegative().optional(),
  items: z.array(z.object({
    product_ID: z.coerce.number().int().positive(),
    provider_ID: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().min(1),
  })).min(1)
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
});

// POST /api/v1/orders - crea orden desde items o desde carrito; valida inventario real
router.post('/', requireAuth, requireRole('superadmin','admin','buyer','seller','common','support'), asyncHandler(async (req,res)=>{
  const b=createSchema.parse(req.body);
<<<<<<< HEAD
  const ctx={requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role, clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const buyerId = b.user_id || b.seller_ID || req.user.sub;
    // Resolver items: desde payload o desde carrito
    let items = b.items || [];
    if ((!items || items.length===0) && b.cart_id) {
      const cartItems = (await client.query(
        `SELECT ci."cart_ID", ci."product_ID", ci."provider_ID", ci."quantity", p."name" as product_name, p."current_price" as unit_price, p."current_stock"
         FROM tbd_carts_items ci JOIN tb_products p ON p."ID"=ci."product_ID" WHERE ci."cart_ID"=$1`, [b.cart_id])).rows;
      if (!cartItems.length) throw new ApiError(400,'El carrito no tiene items');
      items = cartItems.map(it=>({ product_ID: it.product_ID, provider_ID: it.provider_ID, product_name: it.product_name, quantity: Number(it.quantity), unit_price: Number(it.unit_price), current_stock: Number(it.current_stock) }));
    }
    if (!items.length) throw new ApiError(400,'Se requieren items o cart_id');

    // Completar datos de producto y validar inventario
    const resolved = [];
    let stockInsufficient = false;
    let insufficientDetail = null;
    for (const it of items) {
      const prod = (await client.query('SELECT "ID","name","current_price","current_stock","status" FROM tb_products WHERE "ID"=$1 FOR UPDATE', [it.product_ID])).rows[0];
      if (!prod) throw new ApiError(404, `Producto ${it.product_ID} no encontrado`);
      let providerId = it.provider_ID;
      if (!providerId) {
        const prov = (await client.query('SELECT "user_ID" FROM tbd_products_users_providers WHERE "product_ID"=$1 LIMIT 1', [it.product_ID])).rows[0];
        providerId = prov ? prov.user_ID : buyerId;
      }
      const qty = Number(it.quantity);
      const price = Number(it.unit_price ?? prod.current_price ?? 0);
      const available = Number(prod.current_stock ?? 0);
      if (!prod.status || available < qty) {
        stockInsufficient = true;
        insufficientDetail = { product_ID: prod.ID, product_name: prod.name, requested: qty, available };
      }
      resolved.push({ product_ID: prod.ID, provider_ID: providerId, product_name: it.product_name || prod.name, quantity: qty, unit_price: price, subtotal: qty*price });
    }

    const subtotal = resolved.reduce((a,b)=>a + (Number(b.subtotal)||0), 0);
    const shipping = Number(b.shipping_cost || 0);
    const fulfillment = stockInsufficient ? 'Canceled' : mapFulfillment(b.fulfillment_status || 'Pending');

    const o = (await client.query(
      `INSERT INTO tb_buyer_orders ("seller_ID","subtotal","shipping_cost","fulfillment_status","status") VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [buyerId, subtotal, shipping, fulfillment, !stockInsufficient]
    )).rows[0];

    const insertedItems=[];
    for(const it of resolved){
      const ins = (await client.query(
        `INSERT INTO tbd_order_items ("seller_order_ID","product_ID","provider_ID","product_name","quantity","unit_price") VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [o.ID, it.product_ID, it.provider_ID, it.product_name, it.quantity, it.unit_price]
      )).rows[0];
      insertedItems.push(ins);
      // Descontar stock solo si hay inventario suficiente
      if (!stockInsufficient) {
        await client.query('UPDATE tb_products SET "current_stock" = GREATEST("current_stock" - $1, 0), "last_update"=NOW() WHERE "ID"=$2', [it.quantity, it.product_ID]);
      }
    }

    let cancellation = null;
    let couponReassigned = null;
    if (stockInsufficient) {
      // Cancelación automática
      cancellation = (await client.query(
        `INSERT INTO tb_order_cancellations ("order_ID","reason","status","creation_date","created_by") VALUES ($1,$2,true,NOW(),$3) RETURNING *`,
        [o.ID, `No atendida por falta de inventario${insufficientDetail ? ` (producto ${insufficientDetail.product_ID} ${insufficientDetail.product_name}, solicitado ${insufficientDetail.requested}, disponible ${insufficientDetail.available})` : ''}`, `api:${req.clientApp}`]
      )).rows[0];
      for (const it of resolved) {
        await client.query(
          `INSERT INTO tbd_cancellation_items ("cancellation_ID","product_ID","quantity","creation_date","created_by") VALUES ($1,$2,$3,NOW(),$4) ON CONFLICT DO NOTHING`,
          [cancellation.ID, it.product_ID, it.quantity, `api:${req.clientApp}`]
        );
      }
      // Reasignar cupón de regalo si aplica
      if (b.coupon_code || b.payment_method_type === 'gift_coupon') {
        couponReassigned = { code: b.coupon_code || 'GIFT-COUPON', reassigned: true, reason: 'Orden cancelada por falta de inventario', user_id: buyerId };
        // marcar método de pago tipo cupón como disponible de nuevo si fue pasado
        if (b.payment_method_type === 'gift_coupon') {
          // no-op en SQL adicional; la evidencia queda en respuesta y logs
        }
      }
    }

    return { ...o, items: insertedItems, stock_insufficient: stockInsufficient, insufficient_detail: insufficientDetail, cancellation, coupon_reassigned: couponReassigned };
  });
=======
  const ctx={requestId:req.requestId, actorId:req.user.sub, actorRole:req.user.role};
  const ownerId = ['superadmin','admin'].includes(req.user.role) && b.seller_ID ? b.seller_ID : req.user.sub;
  const checkout = await withRequestContext(ctx, async(client)=>createOrder(client, {
    userId:ownerId,
    items:b.items,
    shippingCost:b.shipping_cost ?? 0,
    actorId:req.user.sub,
  }));
  const order = checkout.order;
  if(checkout.inventory_status==='rejected') {
    return res.status(201).json({ ...checkout, tracking_status:'not_created' });
  }
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d

  // Tracking Mongo (best effort)
  try {
    const now = new Date();
    const tracking = {
      id_order: Number(result.ID), id_user: Number(req.user.sub || result.seller_ID), tracking_number: `TRK-${result.ID}-${Date.now()}`,
      paqueteria: 'Pendiente', estado: result.stock_insufficient ? 'cancelado' : 'pendiente', fecha_envio: now, fecha_entrega: null,
      historial: [{fecha: now, estado: result.stock_insufficient ? 'cancelado' : 'pendiente', descripcion: result.stock_insufficient ? 'Orden no atendida por falta de inventario' : 'Pedido creado', ubicacion:'Sistema'}],
      direccion_entrega: {ciudad:'N/A', estado:'N/A', codigo_postal:'00000', pais:'MEX'}, observaciones: result.stock_insufficient ? 'Cancelada por inventario' : 'Creado por API híbrida',
      origen_sql: 'tb_buyer_orders', request_id: req.requestId, actor_id: req.user.sub ?? null, actor_role: req.user.role
    };
    await col('col_shipment_tracking').insertOne(tracking);
<<<<<<< HEAD
    return res.status(result.stock_insufficient ? 409 : 201).json({ ...result, tracking_status: 'created', tracking });
  } catch (e) {
    console.error('[orders] mongo tracking init failed', e.message);
    return res.status(result.stock_insufficient ? 409 : 201).json({ ...result, tracking_status: 'pending_tracking', request_id: req.requestId });
=======
    return res.status(201).json({ ...checkout, tracking_status: 'created', tracking });
  } catch (e) {
    console.error('[orders] mongo tracking init failed', e.message);
    return res.status(202).json({ ...checkout, tracking_status: 'pending_tracking', message: 'Orden creada en SQL; tracking pendiente por fallo en MongoDB', request_id: req.requestId });
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
  }
  }));

const statusSchema = z.object({ fulfillment_status: z.string(), status: z.boolean().optional() });
router.patch('/:id/status', requireAuth, requireRole('superadmin','admin','seller','support','common','buyer'), asyncHandler(async (req,res)=>{
  const b=statusSchema.parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role, clientApp:req.clientApp};
  const row = await withAuditContext(ctx, async(client)=>{
    const cur = (await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[req.params.id])).rows[0];
    if(!cur) throw new ApiError(404,'Pedido no encontrado');
    if(!['superadmin','admin','support'].includes(req.user.role) && String(cur.seller_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
    const fs = mapFulfillment(b.fulfillment_status);
    return (await client.query('UPDATE tb_buyer_orders SET "fulfillment_status"=$1, "status"=COALESCE($2,"status"), "last_update"=NOW() WHERE "ID"=$3 RETURNING *',[fs, b.status ?? null, req.params.id])).rows[0];
  });
  res.json(row);
  }));

// Cancelación parcial de un item + recálculo + reembolso parcial
router.post('/:id/cancel-items', requireAuth, requireRole('superadmin','admin','buyer','common','support'), asyncHandler(async (req,res)=>{
  const body = z.object({
    reason: z.string().optional(),
    items: z.array(z.object({ product_ID: z.coerce.number().int(), quantity: z.coerce.number().int().min(1) })).min(1)
  }).parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role, clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const order = (await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1 FOR UPDATE',[req.params.id])).rows[0];
    if(!order) throw new ApiError(404,'Pedido no encontrado');
    if(!['superadmin','admin','support'].includes(req.user.role) && String(order.seller_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');

    const cancellation = (await client.query(
      `INSERT INTO tb_order_cancellations ("order_ID","reason","status","creation_date","created_by") VALUES ($1,$2,true,NOW(),$3) RETURNING *`,
      [order.ID, body.reason || 'Cancelación parcial', `api:${req.clientApp}`]
    )).rows[0];

    let refundAmount = 0;
    const cancelled = [];
    for (const it of body.items) {
      const oi = (await client.query('SELECT * FROM tbd_order_items WHERE "seller_order_ID"=$1 AND "product_ID"=$2 ORDER BY "ID" DESC LIMIT 1',[order.ID, it.product_ID])).rows[0];
      if(!oi) throw new ApiError(404, `Item producto ${it.product_ID} no encontrado en la orden`);
      const qty = Math.min(Number(it.quantity), Number(oi.quantity));
      await client.query(`INSERT INTO tbd_cancellation_items ("cancellation_ID","product_ID","quantity","creation_date","created_by") VALUES ($1,$2,$3,NOW(),$4) ON CONFLICT ("cancellation_ID","product_ID") DO UPDATE SET "quantity"=EXCLUDED."quantity"`, [cancellation.ID, it.product_ID, qty, `api:${req.clientApp}`]);
      const lineRefund = Number(oi.unit_price) * qty;
      refundAmount += lineRefund;
      // ajustar cantidad del item (o dejar constancia) y devolver stock
      const newQty = Number(oi.quantity) - qty;
      if (newQty > 0) {
        await client.query('UPDATE tbd_order_items SET "quantity"=$1 WHERE "ID"=$2', [newQty, oi.ID]);
      } else {
        await client.query('DELETE FROM tbd_order_items WHERE "ID"=$1', [oi.ID]);
      }
      await client.query('UPDATE tb_products SET "current_stock"="current_stock"+$1, "last_update"=NOW() WHERE "ID"=$2', [qty, it.product_ID]);
      cancelled.push({ product_ID: it.product_ID, quantity: qty, refund: lineRefund });
    }

    const sum = (await client.query('SELECT COALESCE(SUM("quantity"*"unit_price"),0) as total FROM tbd_order_items WHERE "seller_order_ID"=$1',[order.ID])).rows[0];
    const newSubtotal = Number(sum.total || 0);
    const updatedOrder = (await client.query('UPDATE tb_buyer_orders SET "subtotal"=$1, "last_update"=NOW() WHERE "ID"=$2 RETURNING *',[newSubtotal, order.ID])).rows[0];

    const refund = (await client.query(
      `INSERT INTO tb_refunds ("order_ID","reason","amount","status","creation_date","created_by") VALUES ($1,$2,$3,true,NOW(),$4) RETURNING *`,
      [order.ID, body.reason || 'Reembolso parcial por cancelación de item', refundAmount, `api:${req.clientApp}`]
    )).rows[0];

    return { order: updatedOrder, cancellation, cancelled_items: cancelled, refund, new_total: newSubtotal };
  });
  res.status(201).json(result);
  }));

module.exports = router;



