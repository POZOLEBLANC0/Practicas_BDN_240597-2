const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, requireRole('superadmin','admin','support','seller','buyer','common'), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const total=await query('SELECT COUNT(*)::int total FROM tb_returns',[],req.clientApp);
  const data=await query('SELECT * FROM tb_returns ORDER BY "ID" DESC LIMIT $1 OFFSET $2',[limit,offset],req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
  }));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_returns WHERE "ID"=$1',[req.params.id],req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Devolución no encontrada');
  const items=await query('SELECT * FROM tbd_return_items WHERE "return_ID"=$1',[req.params.id],req.clientApp);
  res.json({...r.rows[0], items: items.rows});
  }));

// POST /api/v1/returns - registra devolución de producto dañado y dispara reenvío
router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','support'), asyncHandler(async (req,res)=>{
  const b=z.object({
    order_ID:z.coerce.number().int(),
    reason:z.string().optional(),
    status:z.boolean().optional(),
    items:z.array(z.object({ product_ID:z.coerce.number().int(), quantity:z.coerce.number().int().min(1) })).min(1),
    create_reshipment:z.boolean().optional().default(true),
    address_ID:z.coerce.number().int().optional().nullable(),
  }).parse(req.body);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const order=(await client.query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1',[b.order_ID])).rows[0];
    if(!order) throw new ApiError(404,'Orden no encontrada');
    const ret=(await client.query(
      `INSERT INTO tb_returns ("order_ID","reason","status","creation_date","created_by") VALUES ($1,$2,$3,NOW(),$4) RETURNING *`,
      [b.order_ID, b.reason || 'Devolución de producto dañado', b.status ?? true, `api:${req.clientApp}`]
    )).rows[0];
    const items=[];
    for(const it of b.items){
      const r=(await client.query(
        `INSERT INTO tbd_return_items ("return_ID","product_ID","quantity","creation_date","created_by") VALUES ($1,$2,$3,NOW(),$4) RETURNING *`,
        [ret.ID, it.product_ID, it.quantity, `api:${req.clientApp}`]
      )).rows[0];
      items.push(r);
    }
    let reshipment=null;
    if (b.create_reshipment !== false) {
      reshipment=(await client.query(
        `INSERT INTO tb_shipments ("order_ID","address_ID","carrier","tracking_number","status","creation_date","created_by") VALUES ($1,$2,$3,$4,true,NOW(),$5) RETURNING *`,
        [b.order_ID, b.address_ID ?? null, 'REENVIO-GARANTIA', `RESEND-${b.order_ID}-${Date.now()}`, `api:${req.clientApp}`]
      )).rows[0];
    }
    return { return: ret, items, reshipment };
  });

  // tracking mongo para reenvio
  try {
    if(result.reshipment){
      await col('col_shipment_tracking').insertOne({
        id_order: Number(b.order_ID), id_user: Number(req.user.sub), tracking_number: result.reshipment.tracking_number,
        paqueteria: 'REENVIO-GARANTIA', estado: 'en_preparacion', fecha_envio: new Date(), fecha_entrega: null,
        historial:[{fecha:new Date(), estado:'en_preparacion', descripcion:'Reenvío por garantía/daño', ubicacion:'Sistema'}],
        direccion_entrega:{ciudad:'N/A',estado:'N/A',codigo_postal:'00000',pais:'MEX'}, observaciones:'Reenvío generado por devolución',
        origen_sql:'tb_shipments', request_id:req.requestId, actor_id:req.user.sub ?? null, actor_role:req.user.role
      });
    }
  } catch(e){ /* best effort */ }
  res.status(201).json(result);
  }));

module.exports = router;

