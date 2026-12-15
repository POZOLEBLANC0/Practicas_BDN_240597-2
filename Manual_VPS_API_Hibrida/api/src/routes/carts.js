const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { createOrder } = require('../services/orderService');
const router = express.Router();
const checkoutSchema=z.object({shipping_cost:z.coerce.number().nonnegative().optional()});

async function canAccessCart(req, cartUserId){
  if (['superadmin','admin','support'].includes(req.user.role)) return true;
  return String(req.user.sub) === String(cartUserId);
}

router.get('/', requireAuth, asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isAdmin = ['superadmin','admin','support'].includes(req.user.role);
  const params = []; let where='';
  if(!isAdmin){ params.push(req.user.sub); where='WHERE "user_ID"=$1'; }
  const total = await query(`SELECT COUNT(*)::int total FROM tb_carts ${where}`, params, req.clientApp);
  const data = await query(`SELECT * FROM tb_carts ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset], req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req, r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const items = await query('SELECT * FROM tbd_carts_items WHERE "cart_ID"=$1 ORDER BY "product_ID"',[req.params.id], req.clientApp);
  res.json({...r.rows[0], items: items.rows});
}));

router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','common_user','seller','support'), asyncHandler(async (req,res)=>{
  const schema=z.object({
    user_ID:z.coerce.number().int().optional(),
    user_id:z.coerce.number().int().optional(),
    status:z.boolean().optional(),
    items:z.array(z.object({
      product_ID:z.coerce.number().int().optional(),
      product_id:z.coerce.number().int().optional(),
      provider_ID:z.coerce.number().int().optional(),
      provider_id:z.coerce.number().int().optional(),
      quantity:z.coerce.number().int().min(1),
    })).optional(),
  });
  const b=schema.parse(req.body || {});
  const userId = (['superadmin','admin'].includes(req.user.role) && (b.user_ID || b.user_id)) ? (b.user_ID || b.user_id) : req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row = await withAuditContext(ctx, async(c)=>{
    const ex = await c.query('SELECT * FROM tb_carts WHERE "user_ID"=$1 ORDER BY "ID" DESC LIMIT 1',[userId]);
    let cart = ex.rows[0];
    if(!cart){
      cart = (await c.query('INSERT INTO tb_carts ("user_ID","status") VALUES ($1,$2) RETURNING *',[userId,b.status??true])).rows[0];
    }
    const items = b.items || [];
    for (const it of items) {
      const productId = it.product_ID ?? it.product_id;
      if (!productId) throw new ApiError(422, 'Cada item requiere product_ID');
      let providerId = it.provider_ID ?? it.provider_id;
      if(!providerId){
        const p = await c.query('SELECT "user_ID" FROM tbd_products_users_providers WHERE "product_ID"=$1 LIMIT 1',[productId]);
        providerId = p.rows[0]?.user_ID || userId;
      }
      await c.query('INSERT INTO tbd_carts_items ("cart_ID","provider_ID","product_ID","quantity") VALUES ($1,$2,$3,$4) ON CONFLICT ("cart_ID","provider_ID","product_ID") DO UPDATE SET "quantity"=EXCLUDED."quantity" RETURNING *',[cart.ID,providerId,productId,it.quantity]);
    }
    const outItems = (await c.query('SELECT * FROM tbd_carts_items WHERE "cart_ID"=$1 ORDER BY "product_ID"',[cart.ID])).rows;
    return { ...cart, items: outItems, items_count: outItems.length };
  });
  res.status(201).json(row);
}));

router.patch('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const b=z.object({status:z.boolean().optional()}).parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query('UPDATE tb_carts SET "status"=COALESCE($1,"status"), "last_update"=NOW() WHERE "ID"=$2 RETURNING *',[b.status, req.params.id])).rows[0]);
  res.json(row);
}));

router.delete('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  await withAuditContext(ctx, async(c)=>{ await c.query('DELETE FROM tbd_carts_items WHERE "cart_ID"=$1',[req.params.id]); await c.query('DELETE FROM tb_carts WHERE "ID"=$1',[req.params.id]); });
  res.status(204).send();
}));

router.get('/:id/items', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const items = await query('SELECT * FROM tbd_carts_items WHERE "cart_ID"=$1',[req.params.id], req.clientApp);
  res.json({data:items.rows});
}));

const itemSchema=z.object({product_ID:z.coerce.number().int().optional(), product_id:z.coerce.number().int().optional(), provider_ID:z.coerce.number().int().optional(), provider_id:z.coerce.number().int().optional(), quantity:z.coerce.number().int().min(1)});
router.post('/:id/items', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const b=itemSchema.parse(req.body);
  const productId = b.product_ID ?? b.product_id;
  if(!productId) throw new ApiError(422,'product_ID es requerido');
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row = await withAuditContext(ctx, async(c)=>{
    let providerId = b.provider_ID ?? b.provider_id;
    if(!providerId){
      const p = await c.query('SELECT "user_ID" FROM tbd_products_users_providers WHERE "product_ID"=$1 LIMIT 1',[productId]);
      providerId = p.rows[0]?.user_ID || r.rows[0].user_ID;
    }
    return (await c.query('INSERT INTO tbd_carts_items ("cart_ID","provider_ID","product_ID","quantity") VALUES ($1,$2,$3,$4) ON CONFLICT ("cart_ID","provider_ID","product_ID") DO UPDATE SET "quantity"=tbd_carts_items."quantity"+EXCLUDED."quantity" RETURNING *',[req.params.id,providerId,productId,b.quantity])).rows[0];
  });
  res.status(201).json(row);
}));

router.post('/:id/checkout', requireAuth, asyncHandler(async (req,res)=>{
  const body=checkoutSchema.parse(req.body || {});
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role, clientApp:req.clientApp};
  const checkout=await withAuditContext(ctx, async(c)=>{
    const cartResult=await c.query('SELECT * FROM tb_carts WHERE "ID"=$1 FOR UPDATE',[req.params.id]);
    const cart=cartResult.rows[0];
    if(!cart) throw new ApiError(404,'Carrito no encontrado');
    if(!canAccessCart(req,cart.user_ID)) throw new ApiError(403,'No tienes permisos');
    if(cart.status===false) throw new ApiError(409,'El carrito esta inactivo');
    const itemResult=await c.query(
      'SELECT "product_ID","provider_ID","quantity" FROM tbd_carts_items WHERE "cart_ID"=$1 ORDER BY "product_ID"',
      [req.params.id]
    );
    const result=await createOrder(c, {
      userId:cart.user_ID,
      items:itemResult.rows,
      shippingCost:body.shipping_cost ?? 0,
      actorId:req.user.sub,
    });
    if(result.inventory_status==='reserved') {
      await c.query('DELETE FROM tbd_carts_items WHERE "cart_ID"=$1',[req.params.id]);
    }
    return result;
  });
  res.status(201).json(checkout);
}));

router.patch('/:id/items/:productId', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  const b=z.object({quantity:z.coerce.number().int().min(1), provider_ID:z.coerce.number().int().optional()}).parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row = await withAuditContext(ctx, async(c)=>{
    let providerId = b.provider_ID;
    if(!providerId){
      const p = await c.query('SELECT "provider_ID" FROM tbd_carts_items WHERE "cart_ID"=$1 AND "product_ID"=$2 LIMIT 1',[req.params.id, req.params.productId]);
      providerId = p.rows[0]?.provider_ID;
    }
    const up = await c.query('UPDATE tbd_carts_items SET "quantity"=$1 WHERE "cart_ID"=$2 AND "product_ID"=$3 AND "provider_ID"=$4 RETURNING *',[b.quantity, req.params.id, req.params.productId, providerId]);
    return up.rows[0];
  });
  if(!row) throw new ApiError(404,'Item no encontrado'); res.json(row);
}));

router.delete('/:id/items/:productId', requireAuth, asyncHandler(async (req,res)=>{
  const r = await query('SELECT * FROM tb_carts WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Carrito no encontrado');
  if(!canAccessCart(req,r.rows[0].user_ID)) throw new ApiError(403,'No tienes permisos');
  let provider = req.query.provider_ID;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row = await withAuditContext(ctx, async(c)=> {
    if(!provider){ const p=await c.query('SELECT "provider_ID" FROM tbd_carts_items WHERE "cart_ID"=$1 AND "product_ID"=$2 LIMIT 1',[req.params.id, req.params.productId]); provider=p.rows[0]?.provider_ID; }
    return (await c.query('DELETE FROM tbd_carts_items WHERE "cart_ID"=$1 AND "product_ID"=$2 AND "provider_ID"=$3 RETURNING *',[req.params.id, req.params.productId, provider])).rows[0];
  });
  if(!row) throw new ApiError(404,'Item no encontrado'); res.status(204).send();
}));

module.exports = router;
