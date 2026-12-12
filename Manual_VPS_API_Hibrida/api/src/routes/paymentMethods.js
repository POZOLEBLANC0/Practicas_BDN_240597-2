<<<<<<< HEAD
﻿const express = require('express');
=======
const express = require('express');
const crypto = require('crypto');
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ensurePaymentMethodType, getOrCreateBasePaymentMethod } = require('../utils/biz');
const router = express.Router();

router.get('/', requireAuth, asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isPriv=['superadmin','admin','support'].includes(req.user.role);
  const params=[]; let where='';
  if(!isPriv){ params.push(req.user.sub); where='WHERE "user_ID"=$1'; }
  const total=await query(`SELECT COUNT(*)::int total FROM tbd_user_payment_methods ${where}`,params,req.clientApp);
  const data=await query(`SELECT * FROM tbd_user_payment_methods ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset],req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
}));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id],req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Método de pago no encontrado');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  res.json(r.rows[0]);
}));

<<<<<<< HEAD
const schema=z.object({
  user_ID:z.coerce.number().int().optional(),
  payment_method_type_ID:z.coerce.number().int().optional(),
  type_code:z.string().optional(), // DEBIT_CARD, CREDIT_CARD, DIGITAL_SPIN, SPEI, CASH, GIFT_COUPON
  type_description:z.string().optional(),
  provider:z.string().optional(),
  provider_method_ref:z.string().optional(),
  card_number:z.string().optional(),
  clabe:z.string().optional(),
  coupon_code:z.string().optional(),
  label:z.string().nullable().optional(),
  last_four:z.string().nullable().optional(),
  is_default:z.boolean().optional(),
  status:z.boolean().optional(),
  name:z.string().optional(),
  description:z.string().optional(),
});

router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','seller','support'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const userId=(['superadmin','admin'].includes(req.user.role)&&b.user_ID)?b.user_ID:req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(c)=>{
    const code = (b.type_code || (b.card_number && b.label?.toLowerCase().includes('credito') ? 'CREDIT_CARD' : null) || (b.card_number ? 'DEBIT_CARD' : null) || (b.clabe ? 'SPEI' : null) || (b.coupon_code ? 'GIFT_COUPON' : 'CASH')).toUpperCase();
    const type = b.payment_method_type_ID ? { ID: b.payment_method_type_ID } : await ensurePaymentMethodType(c, { code, description: b.type_description || code });

    const provider = b.provider || (code.includes('SPIN') ? 'SPIN' : code.includes('SPEI') ? 'SPEI' : code.includes('CREDIT') ? 'VISA/MC' : code.includes('DEBIT') ? 'VISA/MC' : code.includes('GIFT') ? 'GIFT' : 'CASH');
    const ref = b.provider_method_ref || b.card_number || b.clabe || b.coupon_code || `CASH-${userId}-${Date.now()}`;
    const last4 = b.last_four || (b.card_number ? String(b.card_number).slice(-4) : (b.clabe ? String(b.clabe).slice(-4) : (b.coupon_code ? String(b.coupon_code).slice(-4) : null)));

    // Registro base en tb_payment_methods (catálogo por usuario)
    const base = await getOrCreateBasePaymentMethod(c, { userId, name: b.name || code, description: b.description || b.label || code });

    const linked = (await c.query(
      `INSERT INTO tbd_user_payment_methods ("user_ID","payment_method_type_ID","provider","provider_method_ref","label","last_four","is_default","status")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [userId, type.ID, provider, String(ref), b.label ?? code, last4, b.is_default ?? false, b.status ?? true]
    )).rows[0];

    return { ...linked, payment_method_base: base, type_code: code };
  });
  res.status(201).json(result);
=======
const schema=z.object({user_ID:z.coerce.number().int().optional(), payment_method_type_ID:z.coerce.number().int(), provider:z.string().min(1), provider_method_ref:z.string().min(1), label:z.string().nullable().optional(), last_four:z.string().length(4).nullable().optional(), simulated_credit_limit:z.coerce.number().nonnegative().nullable().optional(), is_default:z.boolean().optional(), status:z.boolean().optional()});
router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body); const userId=(['superadmin','admin'].includes(req.user.role)&&b.user_ID)?b.user_ID:req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const row=await withRequestContext(ctx, async(c)=>{
    const type=(await c.query('SELECT code FROM tbc_payment_methods_types WHERE "ID"=$1 AND status=TRUE',[b.payment_method_type_ID])).rows[0];
    if(!type) throw new ApiError(422,'Tipo de método de pago inválido o inactivo');
    if(b.simulated_credit_limit != null && type.code !== 'CREDIT_CARD') throw new ApiError(422,'El límite simulado solo aplica a tarjetas de crédito');
    const isTestAccount = type.code !== 'GIFT_COUPON' && /^\d{16}$/.test(b.provider_method_ref);
    const providerMethodRef = isTestAccount
      ? `SIM-ACCOUNT-${crypto.createHash('sha256').update(b.provider_method_ref).digest('hex')}`
      : b.provider_method_ref;
    const lastFour = isTestAccount ? b.provider_method_ref.slice(-4) : (b.last_four ?? null);
    return (await c.query(`INSERT INTO tbd_user_payment_methods ("user_ID","payment_method_type_ID","provider","provider_method_ref","label","last_four","simulated_credit_limit","is_default","status") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,[userId,b.payment_method_type_ID,b.provider,providerMethodRef,b.label??null,lastFour,b.simulated_credit_limit??null,b.is_default??false,b.status??true])).rows[0];
  });
  res.status(201).json(row);
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
}));

router.patch('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id],req.clientApp)).rows[0];
  if(!cur) throw new ApiError(404,'No encontrado');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
<<<<<<< HEAD
  const b=schema.partial().parse(req.body); const keys=Object.keys(b).filter(k=>['payment_method_type_ID','provider','provider_method_ref','label','last_four','is_default','status'].includes(k));
=======
  const b=schema.partial().parse(req.body);
  if (b.provider_method_ref !== undefined && /^\d{16}$/.test(b.provider_method_ref)) {
    const type = (await query(
      'SELECT code FROM tbc_payment_methods_types WHERE "ID"=$1',
      [cur.payment_method_type_ID]
    )).rows[0];
    if (!type) throw new ApiError(422, 'Tipo de método de pago inválido');
    if (type.code !== 'GIFT_COUPON') {
      const accountRef = b.provider_method_ref;
      b.provider_method_ref = `SIM-ACCOUNT-${crypto.createHash('sha256').update(accountRef).digest('hex')}`;
      b.last_four = accountRef.slice(-4);
    }
  }
  const keys=Object.keys(b).filter(k=>k!=='user_ID' && k!=='simulated_credit_limit');
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
  if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(`UPDATE tbd_user_payment_methods SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  res.json(row);
}));

router.delete('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id],req.clientApp)).rows[0];
  if(!cur) throw new ApiError(404,'No encontrado');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  await withAuditContext(ctx, async(c)=> { await c.query('DELETE FROM tbd_user_payment_methods WHERE "ID"=$1',[req.params.id]); });
  res.status(204).send();
}));

module.exports = router;

