const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { withRequestContext, query } = require('../services/pg');
const { ApiError, asyncHandler } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { decidePayment, paymentStatus } = require('../services/paymentSimulator');

const router = express.Router();
const privilegedRoles = ['superadmin','admin','support'];
const addressSchema = z.object({
  address_label: z.string().min(1).max(100),
  recipient_name: z.string().max(150).optional(),
  recipient_phone: z.string().max(25).optional(),
  delivery_instructions: z.string().max(500).optional(),
  is_default: z.boolean().optional(),
  calle: z.string().min(2).max(150),
  numero_exterior: z.string().min(1).max(10),
  numero_interior: z.string().max(10).optional(),
  colonia: z.string().min(2).max(100),
  ciudad: z.string().min(2).max(80),
  estado: z.string().min(2).max(80),
  codigo_postal: z.string().regex(/^[0-9]{5}$/),
  pais: z.string().regex(/^[A-Z]{2,3}$/),
});

function canAccessUser(req, userId) {
  return privilegedRoles.includes(req.user.role) || String(req.user.sub) === String(userId);
}

function canAccessOrder(req, order) {
  return privilegedRoles.includes(req.user.role) || String(req.user.sub) === String(order.seller_ID);
}

function cents(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new ApiError(400, 'Monto inválido');
  return Math.round(amount * 100);
}

async function lockOrder(client, req, orderId) {
  const result = await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1 FOR UPDATE', [orderId]);
  const order = result.rows[0];
  if (!order) throw new ApiError(404, 'Pedido no encontrado');
  if (!canAccessOrder(req, order)) throw new ApiError(403, 'No tienes permisos para este pedido');
  return order;
}

router.get('/users/:uid/shipping-addresses', requireAuth, asyncHandler(async (req, res) => {
  const userId = Number(req.params.uid);
  if (!Number.isInteger(userId) || userId < 1) throw new ApiError(400, 'ID de usuario inválido');
  if (!canAccessUser(req, userId)) throw new ApiError(403, 'No tienes permisos');
  const addresses = await query(
    'SELECT * FROM tb_user_addresses WHERE "user_ID"=$1 ORDER BY "is_default" DESC,"ID" DESC',
    [userId]
  );
  const addressIds = addresses.rows.map(address => address.ID);
  const components = addressIds.length
    ? await query(
      'SELECT * FROM tbd_address_components WHERE "address_ID"=ANY($1::bigint[]) ORDER BY "ID"',
      [addressIds]
    )
    : { rows: [] };
  const componentsByAddress = new Map();
  for (const component of components.rows) {
    const list = componentsByAddress.get(String(component.address_ID)) || [];
    list.push(component);
    componentsByAddress.set(String(component.address_ID), list);
  }
  res.json({
    data: addresses.rows.map(address => ({
      ...address,
      components: componentsByAddress.get(String(address.ID)) || [],
    })),
  });
}));

router.post('/users/:uid/shipping-addresses', requireAuth, asyncHandler(async (req, res) => {
  const userId = Number(req.params.uid);
  if (!Number.isInteger(userId) || userId < 1) throw new ApiError(400, 'ID de usuario inválido');
  if (!canAccessUser(req, userId)) throw new ApiError(403, 'No tienes permisos');
  const body = addressSchema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const address = await withRequestContext(ctx, async (client) => {
    if (body.is_default) {
      await client.query('UPDATE tb_user_addresses SET "is_default"=FALSE WHERE "user_ID"=$1', [userId]);
    }
    const inserted = await client.query(
      `INSERT INTO tb_user_addresses
       ("user_ID","address_label","recipient_name","recipient_phone","delivery_instructions","is_default","status")
       VALUES ($1,$2,$3,$4,$5,$6,TRUE) RETURNING *`,
      [userId, body.address_label, body.recipient_name || null, body.recipient_phone || null,
        body.delivery_instructions || null, body.is_default ?? false]
    );
    const addressId = inserted.rows[0].ID;
    const components = [
      ['street', body.calle],
      ['exterior_number', body.numero_exterior],
      ['interior_number', body.numero_interior],
      ['neighborhood', body.colonia],
      ['city', body.ciudad],
      ['state', body.estado],
      ['postal_code', body.codigo_postal],
      ['country', body.pais],
    ].filter(([, value]) => value !== undefined);
    for (const [componentType, value] of components) {
      await client.query(
        'INSERT INTO tbd_address_components ("address_ID","value","component_type","status") VALUES ($1,$2,$3,TRUE)',
        [addressId, value, componentType]
      );
    }
    return { ...inserted.rows[0], address: Object.fromEntries(components) };
  });
  res.status(201).json(address);
}));

router.post('/coupons', requireAuth, requireRole('superadmin','admin','support'), asyncHandler(async (req, res) => {
  const body = z.object({
    code: z.string().min(4).max(80),
    user_ID: z.coerce.number().int().positive(),
    amount: z.coerce.number().positive(),
    expires_at: z.string().datetime().optional(),
  }).parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const result = await withRequestContext(ctx, (client) => client.query(
    `INSERT INTO tb_gift_coupons (code,"user_ID",initial_amount,balance,expires_at)
     VALUES ($1,$2,$3,$3,$4) RETURNING *`,
    [body.code, body.user_ID, body.amount, body.expires_at || null]
  ));
  res.status(201).json(result.rows[0]);
}));

router.get('/coupons/:code', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM tb_gift_coupons WHERE code=$1', [req.params.code]);
  if (!rows[0]) throw new ApiError(404, 'Cupón no encontrado');
  if (!canAccessUser(req, rows[0].user_ID)) throw new ApiError(403, 'No tienes permisos');
  res.json(rows[0]);
}));

const paymentSchema = z.object({
  payment_method_ID: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive().optional(),
  installment_number: z.coerce.number().int().min(1).max(48).default(1),
  installments_total: z.coerce.number().int().min(1).max(48).default(1),
}).superRefine((body, ctx) => {
  if (body.installment_number > body.installments_total) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['installment_number'], message: 'No puede exceder installments_total' });
  }
});

router.post('/orders/:id/payments', requireAuth, asyncHandler(async (req, res) => {
  const body = paymentSchema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const result = await withRequestContext(ctx, async (client) => {
    const order = await lockOrder(client, req, req.params.id);
    const existing = await client.query(
      `SELECT p.*, t."ID" AS transaction_id, t.transaction_ref, t.response_message AS transaction_message
       FROM tb_payments p
       LEFT JOIN tb_payment_transaction t ON t."payment_ID"=p."ID"
       WHERE p.request_id=$1 LIMIT 1`,
      [req.requestId]
    );
    if (existing.rows[0]) {
      if (String(existing.rows[0].order_ID) !== String(order.ID)) {
        throw new ApiError(409, 'El request_id ya fue utilizado para otra operación');
      }
      return { ...existing.rows[0], idempotent: true };
    }

    if (order.status === false || order.fulfillment_status === 'Canceled') {
      throw new ApiError(409, 'No se puede pagar un pedido cancelado');
    }
    const methodResult = await client.query(
      `SELECT method.*, method_type.code AS type_code
       FROM tbd_user_payment_methods method
       JOIN tbc_payment_methods_types method_type ON method_type."ID"=method."payment_method_type_ID"
       WHERE method."ID"=$1 FOR UPDATE OF method`,
      [body.payment_method_ID]
    );
    const method = methodResult.rows[0];
    if (!method || method.status !== true) throw new ApiError(404, 'Método de pago no encontrado o inactivo');
    if (!canAccessUser(req, method.user_ID)) throw new ApiError(403, 'El método de pago no pertenece al usuario');

    const dueCents = cents(order.subtotal) + cents(order.shipping_cost);
    const paidResult = await client.query(
      `SELECT COALESCE(SUM(CASE WHEN "status"=TRUE THEN "amount" ELSE 0 END),0) AS total,
              COALESCE(BOOL_OR("status"=FALSE),FALSE) AS has_declined
       FROM tb_payments WHERE "order_ID"=$1`,
      [order.ID]
    );
    const paidCents = cents(paidResult.rows[0].total);
    const remainingCents = Math.max(0, dueCents - paidCents);
    if (remainingCents === 0) throw new ApiError(409, 'El pedido ya está pagado');
    const installmentCents = Math.floor(dueCents / body.installments_total);
    const amountCents = body.amount === undefined
      ? (body.installment_number === body.installments_total
        ? dueCents - installmentCents * (body.installments_total - 1)
        : installmentCents)
      : cents(body.amount);
    if (amountCents > remainingCents) throw new ApiError(409, 'El monto supera el saldo pendiente del pedido');

    let coupon = null;
    if (method.type_code === 'GIFT_COUPON') {
      const couponResult = await client.query(
        'SELECT * FROM tb_gift_coupons WHERE code=$1 AND "user_ID"=$2 FOR UPDATE',
        [method.provider_method_ref, method.user_ID]
      );
      const row = couponResult.rows[0];
      coupon = row ? {
        row,
        active: row.status === true && (!row.expires_at || new Date(row.expires_at) > new Date()),
        balanceCents: cents(row.balance),
      } : null;
    }

    let approvedCents = 0;
    if (method.type_code === 'CREDIT_CARD' && method.simulated_credit_limit != null) {
      const creditResult = await client.query(
        `SELECT COALESCE(SUM("amount"),0) AS total FROM tb_payments
         WHERE "user_payment_method_ID"=$1 AND "status"=TRUE`,
        [method.ID]
      );
      approvedCents = cents(creditResult.rows[0].total);
    }
    const decision = decidePayment({
      typeCode: method.type_code,
      amountCents,
      approvedCents,
      creditLimitCents: method.simulated_credit_limit == null ? null : cents(method.simulated_credit_limit),
      coupon: coupon && { active: coupon.active, balanceCents: coupon.balanceCents },
    });

    const paymentResult = await client.query(
      `INSERT INTO tb_payments
       ("order_ID","user_payment_method_ID","amount","status","installment_number","installments_total","response_message","request_id","created_by")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [order.ID, method.ID, amountCents / 100, decision.approved,
        body.installment_number, body.installments_total, decision.reason, req.requestId, String(req.user.sub)]
    );
    const payment = paymentResult.rows[0];
    const transactionRef = `SIM-${crypto.randomUUID()}`;
    const transactionResult = await client.query(
      `INSERT INTO tb_payment_transaction ("payment_ID","transaction_ref","amount","status","response_message","created_by")
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [payment.ID, transactionRef, amountCents / 100, decision.approved, decision.reason, String(req.user.sub)]
    );

    if (decision.approved && coupon) {
      const newBalance = coupon.balanceCents - amountCents;
      await client.query(
        'UPDATE tb_gift_coupons SET balance=$1,status=$2,last_update=NOW() WHERE "ID"=$3',
        [newBalance / 100, newBalance > 0, coupon.row.ID]
      );
    }

    const newPaidCents = paidCents + (decision.approved ? amountCents : 0);
    const hasDeclinedAttempt = Boolean(paidResult.rows[0].has_declined) || !decision.approved;
    const nextPaymentStatus = paymentStatus({ dueCents, approvedCents: newPaidCents, hasDeclinedAttempt });
    await client.query(
      'UPDATE tb_buyer_orders SET payment_status=$1,"last_update"=NOW() WHERE "ID"=$2',
      [nextPaymentStatus, order.ID]
    );
    return {
      payment,
      transaction: transactionResult.rows[0],
      decision: decision.approved ? 'approved' : 'declined',
      order_payment_status: nextPaymentStatus,
      simulation_only: true,
    };
  });
  res.status(201).json(result);
}));

router.post('/orders/:id/process', requireAuth, requireRole('superadmin','admin','support','seller','buyer'), asyncHandler(async (req, res) => {
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const order = await withRequestContext(ctx, async (client) => {
    const current = await lockOrder(client, req, req.params.id);
    if (current.status === false || current.fulfillment_status === 'Canceled') {
      throw new ApiError(409, 'No se puede procesar un pedido cancelado');
    }
    const paid = await client.query(
      'SELECT COALESCE(SUM("amount"),0) AS total FROM tb_payments WHERE "order_ID"=$1 AND "status"=TRUE',
      [current.ID]
    );
    if (cents(paid.rows[0].total) === 0) throw new ApiError(409, 'El pedido requiere al menos un pago autorizado');
    const updated = await client.query(
      `UPDATE tb_buyer_orders SET "fulfillment_status"='Accepted',"last_update"=NOW()
       WHERE "ID"=$1 RETURNING *`,
      [current.ID]
    );
    return updated.rows[0];
  });
  res.json(order);
}));

const cancellationSchema = z.object({
  reason: z.string().min(3).max(500),
  items: z.array(z.object({
    product_ID: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().min(1),
  })).min(1),
});

router.post('/orders/:id/cancellations', requireAuth, asyncHandler(async (req, res) => {
  const body = cancellationSchema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const result = await withRequestContext(ctx, async (client) => {
    const order = await lockOrder(client, req, req.params.id);
    const priorRequest = await client.query(
      `SELECT c.*, r."ID" AS refund_id, r.amount AS refund_amount, r.status AS refund_status
       FROM tb_order_cancellations c
       LEFT JOIN tb_refunds r ON r.request_id=c.request_id
       WHERE c.request_id=$1 LIMIT 1`,
      [req.requestId]
    );
    if (priorRequest.rows[0]) {
      if (String(priorRequest.rows[0].order_ID) !== String(order.ID)) {
        throw new ApiError(409, 'El request_id ya fue utilizado para otra operación');
      }
      return {
        cancellation: priorRequest.rows[0],
        refund: priorRequest.rows[0].refund_id ? {
          ID: priorRequest.rows[0].refund_id,
          amount: priorRequest.rows[0].refund_amount,
          status: priorRequest.rows[0].refund_status,
        } : null,
        idempotent: true,
      };
    }
    if (['Sent','Delivered','Returned','Canceled'].includes(order.fulfillment_status)) {
      throw new ApiError(409, 'El pedido ya fue enviado o cerrado; usa una devolución');
    }
    const seen = new Set();
    let refundCents = 0;
    for (const item of body.items) {
      if (seen.has(item.product_ID)) throw new ApiError(422, 'No repitas productos en la cancelación');
      seen.add(item.product_ID);
      const orderItems = await client.query(
        `SELECT "quantity","unit_price" FROM tbd_order_items
         WHERE "seller_order_ID"=$1 AND "product_ID"=$2 FOR UPDATE`,
        [order.ID, item.product_ID]
      );
      if (!orderItems.rows.length) throw new ApiError(404, `El producto ${item.product_ID} no pertenece al pedido`);
      const totalPurchased = orderItems.rows.reduce((sum, row) => sum + Number(row.quantity), 0);
      const prior = await client.query(
        `SELECT
           COALESCE((SELECT SUM(ci."quantity") FROM tbd_cancellation_items ci
             JOIN tb_order_cancellations c ON c."ID"=ci."cancellation_ID"
             WHERE c."order_ID"=$1 AND ci."product_ID"=$2 AND c."status"=TRUE),0) AS cancelled,
           COALESCE((SELECT SUM(ri."quantity") FROM tbd_return_items ri
             JOIN tb_returns r ON r."ID"=ri."return_ID"
             WHERE r."order_ID"=$1 AND ri."product_ID"=$2 AND r."status"=TRUE),0) AS returned`,
        [order.ID, item.product_ID]
      );
      const unavailable = Number(prior.rows[0].cancelled) + Number(prior.rows[0].returned);
      if (item.quantity > totalPurchased - unavailable) {
        throw new ApiError(409, `La cantidad a cancelar supera la cantidad disponible del producto ${item.product_ID}`);
      }
      let unitsLeft = item.quantity;
      for (const row of orderItems.rows) {
        const units = Math.min(unitsLeft, Number(row.quantity));
        refundCents += cents(row.unit_price) * units;
        unitsLeft -= units;
        if (!unitsLeft) break;
      }
    }

    const paid = await client.query(
      'SELECT COALESCE(SUM("amount"),0) AS total FROM tb_payments WHERE "order_ID"=$1 AND "status"=TRUE',
      [order.ID]
    );
    const priorRefunds = await client.query(
      'SELECT COALESCE(SUM("amount"),0) AS total FROM tb_refunds WHERE "order_ID"=$1 AND "status"=TRUE',
      [order.ID]
    );
    const totalPaid = cents(paid.rows[0].total);
    const priorRefunded = cents(priorRefunds.rows[0].total);
    const refundAmountCents = Math.min(refundCents, Math.max(0, totalPaid - priorRefunded));

    const cancellation = (await client.query(
      `INSERT INTO tb_order_cancellations ("order_ID","reason","status","created_by","request_id")
       VALUES ($1,$2,TRUE,$3,$4) RETURNING *`,
      [order.ID, body.reason, String(req.user.sub), req.requestId]
    )).rows[0];
    for (const item of body.items) {
      await client.query(
        `INSERT INTO tbd_cancellation_items ("cancellation_ID","product_ID","quantity","created_by")
         VALUES ($1,$2,$3,$4)`,
        [cancellation.ID, item.product_ID, item.quantity, String(req.user.sub)]
      );
      await client.query(
        'UPDATE tb_products SET "current_stock"="current_stock"+$1,"last_update"=NOW() WHERE "ID"=$2',
        [item.quantity, item.product_ID]
      );
    }
    const refund = refundAmountCents > 0 ? (await client.query(
      `INSERT INTO tb_refunds ("order_ID","reason","amount","status","created_by","request_id")
       VALUES ($1,$2,$3,TRUE,$4,$5) RETURNING *`,
      [order.ID, body.reason, refundAmountCents / 100, String(req.user.sub), req.requestId]
    )).rows[0] : null;
    const remaining = await client.query(
      `SELECT COALESCE(SUM(oi."quantity"),0)
         - COALESCE((SELECT SUM(ci."quantity") FROM tbd_cancellation_items ci
           JOIN tb_order_cancellations c ON c."ID"=ci."cancellation_ID"
           WHERE c."order_ID"=$1 AND c."status"=TRUE),0)
         - COALESCE((SELECT SUM(ri."quantity") FROM tbd_return_items ri
           JOIN tb_returns r ON r."ID"=ri."return_ID"
           WHERE r."order_ID"=$1 AND r."status"=TRUE),0) AS quantity
       FROM tbd_order_items oi WHERE oi."seller_order_ID"=$1`,
      [order.ID]
    );
    const totalRefunded = priorRefunded + refundAmountCents;
    const nextPaymentStatus = totalPaid > 0 && totalRefunded >= totalPaid
      ? 'refunded'
      : totalRefunded > 0
        ? 'partially_refunded'
        : (order.payment_status || 'pending');
    const nextSubtotal = Math.max(0, cents(order.subtotal) - refundCents);
    const nextFulfillment = Number(remaining.rows[0].quantity) === 0 ? 'Canceled' : order.fulfillment_status;
    const updatedOrder = (await client.query(
      `UPDATE tb_buyer_orders SET "subtotal"=$1,"status"=$2,"fulfillment_status"=$3,"payment_status"=$4,"last_update"=NOW()
       WHERE "ID"=$5 RETURNING *`,
      [nextSubtotal / 100, nextFulfillment !== 'Canceled', nextFulfillment, nextPaymentStatus, order.ID]
    )).rows[0];
    return { order: updatedOrder, cancellation, refund, refunded_amount: refundAmountCents / 100 };
  });
  res.status(201).json(result);
}));

const returnSchema = z.object({
  reason: z.string().min(3).max(500),
  items: z.array(z.object({
    product_ID: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().min(1),
  })).min(1),
  reship: z.boolean().default(false),
  carrier: z.string().max(50).optional(),
  tracking_number: z.string().max(100).optional(),
});

router.post('/orders/:id/returns', requireAuth, asyncHandler(async (req, res) => {
  const body = returnSchema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const result = await withRequestContext(ctx, async (client) => {
    const order = await lockOrder(client, req, req.params.id);
    const previous = await client.query(
      'SELECT * FROM tb_returns WHERE request_id=$1 LIMIT 1',
      [req.requestId]
    );
    if (previous.rows[0]) {
      if (String(previous.rows[0].order_ID) !== String(order.ID)) {
        throw new ApiError(409, 'El request_id ya fue utilizado para otra operación');
      }
      const shipments = await client.query(
        'SELECT * FROM tb_shipments WHERE "order_ID"=$1 AND shipment_type=\'replacement\' ORDER BY "ID" DESC LIMIT 1',
        [previous.rows[0].order_ID]
      );
      return {
        return: previous.rows[0],
        items: (await client.query('SELECT * FROM tbd_return_items WHERE "return_ID"=$1', [previous.rows[0].ID])).rows,
        replacement_shipment: shipments.rows[0] || null,
        idempotent: true,
      };
    }
    if (order.fulfillment_status !== 'Delivered') throw new ApiError(409, 'Solo se aceptan devoluciones de pedidos entregados');
    const seen = new Set();
    for (const item of body.items) {
      if (seen.has(item.product_ID)) throw new ApiError(422, 'No repitas productos en la devolución');
      seen.add(item.product_ID);
      const purchased = await client.query(
        `SELECT "quantity" FROM tbd_order_items
         WHERE "seller_order_ID"=$1 AND "product_ID"=$2 FOR UPDATE`,
        [order.ID, item.product_ID]
      );
      const purchasedQuantity = purchased.rows.reduce((sum, row) => sum + Number(row.quantity), 0);
      if (purchasedQuantity === 0) throw new ApiError(404, `El producto ${item.product_ID} no pertenece al pedido`);
      const prior = await client.query(
        `SELECT
           COALESCE((SELECT SUM(ci."quantity") FROM tbd_cancellation_items ci
             JOIN tb_order_cancellations c ON c."ID"=ci."cancellation_ID"
             WHERE c."order_ID"=$1 AND ci."product_ID"=$2 AND c."status"=TRUE),0) AS cancelled,
           COALESCE((SELECT SUM(ri."quantity") FROM tbd_return_items ri
             JOIN tb_returns r ON r."ID"=ri."return_ID"
             WHERE r."order_ID"=$1 AND ri."product_ID"=$2 AND r."status"=TRUE),0) AS returned`,
        [order.ID, item.product_ID]
      );
      if (item.quantity > purchasedQuantity - Number(prior.rows[0].cancelled) - Number(prior.rows[0].returned)) {
        throw new ApiError(409, `La cantidad a devolver supera la cantidad recibida del producto ${item.product_ID}`);
      }
    }
    const returnRecord = (await client.query(
      `INSERT INTO tb_returns ("order_ID","reason","status","created_by","request_id")
       VALUES ($1,$2,TRUE,$3,$4) RETURNING *`,
      [order.ID, body.reason, String(req.user.sub), req.requestId]
    )).rows[0];
    for (const item of body.items) {
      await client.query(
        `INSERT INTO tbd_return_items ("return_ID","product_ID","quantity","created_by")
         VALUES ($1,$2,$3,$4)`,
        [returnRecord.ID, item.product_ID, item.quantity, String(req.user.sub)]
      );
    }

    let replacementShipment = null;
    if (body.reship) {
      const addressResult = await client.query(
        `SELECT "address_ID" FROM tb_shipments WHERE "order_ID"=$1 AND "address_ID" IS NOT NULL
         ORDER BY "ID" DESC LIMIT 1`,
        [order.ID]
      );
      if (!addressResult.rows[0]) throw new ApiError(409, 'El pedido no tiene domicilio SQL para el reenvío');
      const shipmentResult = await client.query(
        `INSERT INTO tb_shipments ("order_ID","address_ID","carrier","tracking_number","status","shipment_status","shipment_type","created_by")
         VALUES ($1,$2,$3,$4,TRUE,'created','replacement',$5) RETURNING *`,
        [order.ID, addressResult.rows[0].address_ID, body.carrier || 'Mensajería simulada',
          body.tracking_number || `RPL-${order.ID}-${crypto.randomUUID().slice(0,8)}`, String(req.user.sub)]
      );
      replacementShipment = shipmentResult.rows[0];
    }
    return { return: returnRecord, items: body.items, replacement_shipment: replacementShipment };
  });
  res.status(201).json(result);
}));

module.exports = router;
