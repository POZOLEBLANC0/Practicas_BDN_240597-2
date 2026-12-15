const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { normalizeRole } = require('../utils/roles');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total = await query('SELECT COUNT(*)::int total FROM tb_payments', [], req.clientApp);
  const data = await query('SELECT * FROM tb_payments ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset], req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common','common_user'), asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_payments WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Pago no encontrado');
  const tx = await query('SELECT * FROM tb_payment_transaction WHERE "payment_ID"=$1 ORDER BY "ID" ASC',[req.params.id], req.clientApp);
  res.json({ ...r.rows[0], transactions: tx.rows });
}));

const schema=z.object({
  order_ID:z.coerce.number().int().optional(),
  cart_id:z.coerce.number().int().optional(),
  cart_ID:z.coerce.number().int().optional(),
  user_payment_method_ID:z.coerce.number().int().nullable().optional(),
  payment_method_id:z.coerce.number().int().nullable().optional(),
  amount:z.coerce.number().nonnegative().optional(),
  status:z.boolean().optional(),
  payment_type:z.enum(['single','installment','cash','spei','gift_coupon','debit','credit']).optional(),
  installments:z.coerce.number().int().min(1).max(60).optional(),
  installment_number:z.coerce.number().int().min(1).optional(),
  force_outcome:z.enum(['approved','rejected']).optional(),
  rejection_reason:z.string().optional(),
  pending:z.boolean().optional(), // guia: crear como pendiente
});

async function insertTx(client, { paymentId, amount, status, ref, outcome, reason, actor, txStatus }) {
  const txRef = [ref, outcome || (status ? 'AUTORIZADA' : 'RECHAZADA'), reason || null].filter(Boolean).join('|');
  // transaction_status column exists (runtime adjustment); include if present
  return (await client.query(
    `INSERT INTO tb_payment_transaction ("payment_ID","transaction_ref","amount","status","creation_date","created_by", transaction_status)
     VALUES ($1,$2,$3,$4,NOW(),$5,$6) RETURNING *`,
    [paymentId, txRef, amount, status, actor || 'api', txStatus || (status ? 'authorized' : 'pending')]
  )).rows[0];
}

async function resolveCartTotal(client, cartId) {
  const cart = (await client.query('SELECT * FROM tb_carts WHERE "ID"=$1', [cartId])).rows[0];
  if (!cart) throw new ApiError(404, 'Carrito no encontrado');
  const sum = (await client.query(
    `SELECT COALESCE(SUM(ci."quantity" * p."current_price"),0) AS total
     FROM tbd_carts_items ci JOIN tb_products p ON p."ID"=ci."product_ID" WHERE ci."cart_ID"=$1`, [cartId]
  )).rows[0];
  return { cart, total: Number(sum.total || 0) };
}

async function promoteToBuyer(client, userIds) {
  for (const uid of userIds.filter(Boolean)) {
    await client.query(
      "UPDATE tb_users SET role='buyer', \"last_update\"=NOW() WHERE \"ID\"=$1 AND (role IS NULL OR role='common' OR role='common_user' OR role='user_not_registered')",
      [uid]
    );
  }
}

router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','common_user','seller'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body);
  const cartId = b.cart_id ?? b.cart_ID ?? null;
  const methodId = b.user_payment_method_ID ?? b.payment_method_id ?? null;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};

  // GUIA FLOW: pago pendiente vinculado a carrito + metodo (antes de convertir a orden)
  const guidePendingFlow = !!cartId && !b.order_ID;
  if (guidePendingFlow || b.pending === true) {
    const result = await withAuditContext(ctx, async(client)=>{
      const { cart, total } = await resolveCartTotal(client, cartId);
      if (String(cart.user_ID) !== String(req.user.sub) && !['superadmin','admin','support'].includes(normalizeRole(req.user.role))) {
        throw new ApiError(403,'No tienes permisos sobre este carrito');
      }
      const amount = b.amount != null ? Number(b.amount) : total;
      const pay = (await client.query(
        `INSERT INTO tb_payments ("order_ID","cart_id","user_payment_method_ID","amount","status","payment_status","creation_date","created_by")
         VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7) RETURNING *`,
        [b.order_ID ?? null, cartId, methodId, amount, false, 'pending', `api:${req.clientApp}`]
      )).rows[0];
      const tx = await insertTx(client, {
        paymentId: pay.ID, amount, status: false,
        ref: `PETICION_PAGO|cart:${cartId}|order:${b.order_ID ?? 'N/A'}`,
        outcome: 'PENDIENTE_AUTORIZACION', reason: 'Pendiente de autorizacion',
        actor: `api:${req.clientApp}`, txStatus: 'pending'
      });
      return {
        ...pay,
        cart_ID: cartId,
        payment_status: 'pending',
        payment_state: 'Pendiente de autorizacion',
        transactions: [tx],
        message: 'Pago registrado en estado pendiente de autorizacion. Usa PATCH /api/v1/payments/{id}/authorize para autorizarlo.'
      };
    });
    return res.status(201).json(result);
  }

  // LEGACY FLOW (compatibilidad con flujo anterior / 5 casos): order_ID, se procesa (peticion+respuesta)
  if (!b.order_ID) throw new ApiError(422, 'Se requiere order_ID o cart_id');
  const result = await withAuditContext(ctx, async(client)=>{
    const order = (await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[b.order_ID])).rows[0];
    if(!order) throw new ApiError(404,'Orden no encontrada');
    let amount = b.amount;
    if (amount == null) {
      const sum = (await client.query('SELECT COALESCE(SUM("subtotal"),0) as total FROM tbd_order_items WHERE "seller_order_ID"=$1',[b.order_ID])).rows[0];
      const base = Number(sum.total || order.subtotal || 0) + Number(order.shipping_cost || 0);
      amount = base;
    }
    const installments = b.installments && b.installments > 1 ? b.installments : 1;
    const isInstallment = installments > 1 || b.payment_type === 'installment';
    const perAmount = isInstallment ? Number((amount / installments).toFixed(2)) : Number(amount);

    const payments = [];
    for (let i=1; i<=installments; i++) {
      const isLast = i === installments;
      let approved = true;
      let reason = null;
      if (b.force_outcome === 'rejected' && (!b.installment_number || b.installment_number === i)) { approved = false; reason = b.rejection_reason || 'rechazado'; }
      if (isInstallment && installments === 6 && isLast && b.force_outcome !== 'approved') { approved = false; reason = b.rejection_reason || 'limite excedido de credito'; }
      if (b.force_outcome === 'approved') { approved = true; reason = null; }

      const p = (await client.query(
        `INSERT INTO tb_payments ("order_ID","cart_id","user_payment_method_ID","amount","status","payment_status","creation_date","created_by")
         VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7) RETURNING *`,
        [b.order_ID, cartId, methodId, perAmount, approved, approved ? 'authorized' : 'rejected', `api:${req.clientApp}`]
      )).rows[0];

      const petition = await insertTx(client, { paymentId: p.ID, amount: perAmount, status: true, ref: `PETICION_PAGO|orden:${b.order_ID}|cuota:${i}/${installments}`, outcome: 'ENVIADA', actor: `api:${req.clientApp}`, txStatus: 'sent' });
      const response = await insertTx(client, { paymentId: p.ID, amount: perAmount, status: approved, ref: `RESPUESTA_BANCA|orden:${b.order_ID}|cuota:${i}/${installments}`, outcome: approved ? 'AUTORIZADA' : 'RECHAZADA', reason: reason, actor: `api:${req.clientApp}`, txStatus: approved ? 'authorized' : 'rejected' });

      if (approved) {
        const buyerId = order.seller_ID; // en este esquema seller_ID se usa como owner/cliente de la orden en flujo actual
        await promoteToBuyer(client, [buyerId, req.user?.sub]);
      }

      payments.push({ ...p, installment: i, installments, transactions: [petition, response], outcome: approved ? 'AUTORIZADA' : 'RECHAZADA', rejection_reason: reason });
    }

    const allApproved = payments.every(p=>p.outcome==='AUTORIZADA');
    if (allApproved) {
      await client.query("UPDATE tb_buyer_orders SET \"fulfillment_status\"='Accepted', \"last_update\"=NOW() WHERE \"ID\"=$1 AND \"fulfillment_status\" IN ('Pending')", [b.order_ID]);
    }

    return { order_ID: b.order_ID, payment_type: isInstallment ? 'installment' : (b.payment_type || 'single'), installments, all_approved: allApproved, payments };
  });
  res.status(201).json(result);
}));

// Guia Actividad 08: autorizar pago pendiente
router.patch('/:id/authorize', requireAuth, requireRole('superadmin','admin','support'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const pay = (await client.query('SELECT * FROM tb_payments WHERE "ID"=$1 FOR UPDATE',[req.params.id])).rows[0];
    if(!pay) throw new ApiError(404,'Pago no encontrado');
    if (pay.status === true || pay.payment_status === 'authorized') {
      const tx = await query('SELECT * FROM tb_payment_transaction WHERE "payment_ID"=$1 ORDER BY "ID" ASC',[pay.ID], req.clientApp).catch(()=>({rows:[]}));
      return { ...pay, payment_status: 'authorized', payment_state: 'Autorizado', transactions: tx.rows, already_authorized: true };
    }

    const amount = Number(pay.amount || 0);
    const response = await insertTx(client, {
      paymentId: pay.ID, amount, status: true,
      ref: `RESPUESTA_BANCA|cart:${(pay.cart_id ?? pay.cart_ID) ?? 'N/A'}|order:${pay.order_ID ?? 'N/A'}`,
      outcome: 'AUTORIZADA', reason: 'Pago autorizado',
      actor: `api:${req.clientApp}`, txStatus: 'authorized'
    });

    const upd = (await client.query(
      `UPDATE tb_payments SET "status"=true, payment_status='authorized', authorized_at=NOW(), authorized_by=$1, "last_update"=NOW() WHERE "ID"=$2 RETURNING *`,
      [req.user.sub, pay.ID]
    )).rows[0];

    // promover usuario dueño del carrito/orden a buyer
    let buyerId = null;
    if (pay.order_ID) {
      const o = (await client.query('SELECT "seller_ID" FROM tb_buyer_orders WHERE "ID"=$1',[pay.order_ID])).rows[0];
      buyerId = o?.seller_ID ?? null;
    }
    if (!buyerId && (pay.cart_id ?? pay.cart_ID)) {
      const c = (await client.query('SELECT "user_ID" FROM tb_carts WHERE "ID"=$1',[(pay.cart_id ?? pay.cart_ID)])).rows[0];
      buyerId = c?.user_ID ?? null;
    }
    await promoteToBuyer(client, [buyerId]);

    // si hay orden vinculada, marcarla como pagada/aceptada
    if (pay.order_ID) {
      await client.query("UPDATE tb_buyer_orders SET \"fulfillment_status\"='Accepted', \"last_update\"=NOW() WHERE \"ID\"=$1 AND \"fulfillment_status\" IN ('Pending')", [pay.order_ID]);
    }

    const txs = (await client.query('SELECT * FROM tb_payment_transaction WHERE "payment_ID"=$1 ORDER BY "ID" ASC',[pay.ID])).rows;
    return { ...upd, payment_status: 'authorized', payment_state: 'Autorizado', promoted_to: 'buyer', transactions: txs, authorization_transaction: response };
  });
  res.json(result);
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const keys=Object.keys(b).filter(k=>!['payment_type','installments','installment_number','force_outcome','rejection_reason','pending','cart_id','cart_ID','payment_method_id'].includes(k));
  if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(`UPDATE tb_payments SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  if(!row) throw new ApiError(404,'Pago no encontrado'); res.json(row);
}));

router.delete('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query('DELETE FROM tb_payments WHERE "ID"=$1 RETURNING "ID"',[req.params.id])).rows[0]);
  if(!row) throw new ApiError(404,'Pago no encontrado'); res.status(204).send();
}));
module.exports = router;
