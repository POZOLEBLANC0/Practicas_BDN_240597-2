const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
<<<<<<< HEAD
  const total = await query('SELECT COUNT(*)::int total FROM tb_payments', [], req.clientApp);
  const data = await query('SELECT * FROM tb_payments ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset], req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_payments WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Pago no encontrado');
  const tx = await query('SELECT * FROM tb_payment_transaction WHERE "payment_ID"=$1 ORDER BY "ID" ASC',[req.params.id], req.clientApp);
  res.json({ ...r.rows[0], transactions: tx.rows });
}));

const schema=z.object({
  order_ID:z.coerce.number().int(),
  user_payment_method_ID:z.coerce.number().int().nullable().optional(),
  amount:z.coerce.number().nonnegative().optional(),
  status:z.boolean().optional(),
  payment_type:z.enum(['single','installment','cash','spei','gift_coupon','debit','credit']).optional(),
  installments:z.coerce.number().int().min(1).max(60).optional(),
  installment_number:z.coerce.number().int().min(1).optional(),
  force_outcome:z.enum(['approved','rejected']).optional(),
  rejection_reason:z.string().optional(),
});

async function insertTx(client, { paymentId, amount, status, ref, outcome, reason, actor }) {
  const txRef = [ref, outcome || (status ? 'AUTORIZADA' : 'RECHAZADA'), reason || null].filter(Boolean).join('|');
  return (await client.query(
    `INSERT INTO tb_payment_transaction ("payment_ID","transaction_ref","amount","status","creation_date","created_by") VALUES ($1,$2,$3,$4,NOW(),$5) RETURNING *`,
    [paymentId, txRef, amount, status, actor || 'api']
  )).rows[0];
}

router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','seller'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const order = (await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[b.order_ID])).rows[0];
    if(!order) throw new ApiError(404,'Orden no encontrada');
    // determinar monto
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
      // Regla caso 2: 6to pago rechazado por límite excedido de crédito
      let approved = true;
      let reason = null;
      if (b.force_outcome === 'rejected' && (!b.installment_number || b.installment_number === i)) { approved = false; reason = b.rejection_reason || 'rechazado'; }
      if (isInstallment && installments === 6 && isLast && b.force_outcome !== 'approved') { approved = false; reason = b.rejection_reason || 'límite excedido de crédito'; }
      if (b.force_outcome === 'approved') { approved = true; reason = null; }

      const p = (await client.query(
        'INSERT INTO tb_payments ("order_ID","user_payment_method_ID","amount","status","creation_date","created_by") VALUES ($1,$2,$3,$4,NOW(),$5) RETURNING *',
        [b.order_ID, b.user_payment_method_ID ?? null, perAmount, approved, `api:${req.clientApp}`]
      )).rows[0];

      // 2 registros en tb_payment_transaction por intento
      const petition = await insertTx(client, { paymentId: p.ID, amount: perAmount, status: true, ref: `PETICION_PAGO|orden:${b.order_ID}|cuota:${i}/${installments}`, outcome: 'ENVIADA', actor: `api:${req.clientApp}` });
      const response = await insertTx(client, { paymentId: p.ID, amount: perAmount, status: approved, ref: `RESPUESTA_BANCA|orden:${b.order_ID}|cuota:${i}/${installments}`, outcome: approved ? 'AUTORIZADA' : 'RECHAZADA', reason: reason, actor: `api:${req.clientApp}` });

      // Si autorizado, promover a buyer (Nivel 2)
      if (approved) {
        const buyerId = order.seller_ID; // en este esquema seller_ID se usa como owner/cliente de la orden en flujo actual
        await client.query("UPDATE tb_users SET role='buyer', \"last_update\"=NOW() WHERE \"ID\"=$1 AND (role IS NULL OR role='common' OR role='user_not_registered')", [buyerId]);
        // también promover al actor autenticado si aplica
        if (req.user?.sub) {
          await client.query("UPDATE tb_users SET role='buyer', \"last_update\"=NOW() WHERE \"ID\"=$1 AND (role IS NULL OR role='common' OR role='user_not_registered')", [req.user.sub]);
        }
      }

      payments.push({ ...p, installment: i, installments, transactions: [petition, response], outcome: approved ? 'AUTORIZADA' : 'RECHAZADA', rejection_reason: reason });
    }

    // Si todos aprobados marcar orden como pagada/aceptada cuando estaba pendiente
    const allApproved = payments.every(p=>p.outcome==='AUTORIZADA');
    if (allApproved) {
      await client.query("UPDATE tb_buyer_orders SET \"fulfillment_status\"='Accepted', \"last_update\"=NOW() WHERE \"ID\"=$1 AND \"fulfillment_status\" IN ('Pending')", [b.order_ID]);
    }

    return { order_ID: b.order_ID, payment_type: isInstallment ? 'installment' : (b.payment_type || 'single'), installments, all_approved: allApproved, payments };
  });
  res.status(201).json(result);
=======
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
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
}));

router.patch('/:id', requireAuth, requireRole('superadmin','admin'), asyncHandler(async (req,res)=>{
  const b=schema.partial().parse(req.body); const keys=Object.keys(b).filter(k=>!['payment_type','installments','installment_number','force_outcome','rejection_reason'].includes(k));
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
