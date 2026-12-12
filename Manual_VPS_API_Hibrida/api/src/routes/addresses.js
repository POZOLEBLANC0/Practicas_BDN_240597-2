const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/', requireAuth, asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const isPriv=['superadmin','admin','support'].includes(req.user.role);
  const params=[]; let where='';
  if(!isPriv){ params.push(req.user.sub); where='WHERE "user_ID"=$1'; }
  const total=await query(`SELECT COUNT(*)::int total FROM tb_user_addresses ${where}`,params, req.clientApp);
  const data=await query(`SELECT * FROM tb_user_addresses ${where} ORDER BY "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset], req.clientApp);
  res.json({data:data.rows,page,limit,total:total.rows[0].total});
  }));

router.get('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const r=await query('SELECT * FROM tb_user_addresses WHERE "ID"=$1',[req.params.id], req.clientApp);
  if(!r.rows[0]) throw new ApiError(404,'Dirección no encontrada');
  if(!['superadmin','admin','support'].includes(req.user.role) && String(r.rows[0].user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const comps=await query('SELECT * FROM tbd_address_components WHERE "address_ID"=$1 ORDER BY "ID"',[req.params.id], req.clientApp);
  res.json({...r.rows[0], components: comps.rows});
  }));

const schema=z.object({
  user_ID:z.coerce.number().int().optional(),
  address_label:z.string().min(1).max(100),
  recipient_name:z.string().max(150).optional().nullable(),
  recipient_phone:z.string().max(25).optional().nullable(),
  delivery_instructions:z.string().max(500).optional().nullable(),
  latitude:z.coerce.number().optional().nullable(),
  longitude:z.coerce.number().optional().nullable(),
  is_default:z.boolean().optional(),
  is_pickup_point:z.boolean().optional(),
  status:z.boolean().optional(),
  components:z.array(z.object({ value:z.string().min(1), component_type:z.string().min(1), address_sup_ID:z.coerce.number().int().nullable().optional() })).optional(),
  // compat mongo-style
  calle:z.string().optional(), ciudad:z.string().optional(), estado:z.string().optional(), cp:z.string().optional(), pais:z.string().optional(), colonia:z.string().optional(), numero_exterior:z.string().optional(), numero_interior:z.string().optional(), referencias:z.string().optional(),
});

router.post('/', requireAuth, requireRole('superadmin','admin','buyer','common','seller','support'), asyncHandler(async (req,res)=>{
  const b=schema.parse(req.body);
  const userId = (['superadmin','admin'].includes(req.user.role) && b.user_ID) ? b.user_ID : req.user.sub;
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const result = await withAuditContext(ctx, async(client)=>{
    const addr = (await client.query(
      `INSERT INTO tb_user_addresses ("user_ID","address_label","recipient_name","recipient_phone","delivery_instructions","latitude","longitude","is_default","status")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [userId, b.address_label, b.recipient_name ?? null, b.recipient_phone ?? null, b.delivery_instructions ?? (b.is_pickup_point ? 'PUNTO DE RECOLECCIÓN' : null), b.latitude ?? null, b.longitude ?? null, b.is_default ?? false, b.status ?? true]
    )).rows[0];

    // componentes de dirección
    const comps = [];
    const provided = b.components || [];
    const inferred = [];
    const map = { calle:'street', colonia:'neighborhood', ciudad:'city', estado:'state', cp:'postal_code', pais:'country', numero_exterior:'exterior_number', numero_interior:'interior_number', referencias:'reference' };
    for (const [k,t] of Object.entries(map)) { if (b[k]) inferred.push({ value: String(b[k]), component_type: t }); }
    const all = provided.length ? provided : inferred;
    for (const c of all) {
      const row = (await client.query(
        `INSERT INTO tbd_address_components ("address_ID","value","component_type","status","address_sup_ID") VALUES ($1,$2,$3,true,$4) RETURNING *`,
        [addr.ID, c.value, c.component_type, c.address_sup_ID ?? null]
      )).rows[0];
      comps.push(row);
    }
    return { ...addr, components: comps, is_pickup_point: !!b.is_pickup_point };
  });

  // Reflejar en Mongo (col_users_adress) para capa hibrida
  try {
    const doc = {
      id_sql_address: Number(result.ID),
      id_usuario: Number((['superadmin','admin'].includes(req.user.role) && b.user_ID) ? b.user_ID : req.user.sub),
      etiqueta: b.address_label,
      calle: b.calle || (result.components.find(c=>c.component_type==='street')?.value) || b.address_label,
      ciudad: b.ciudad || (result.components.find(c=>c.component_type==='city')?.value) || '-',
      estado: b.estado || (result.components.find(c=>c.component_type==='state')?.value) || '-',
      cp: b.cp || (result.components.find(c=>c.component_type==='postal_code')?.value) || '00000',
      pais: b.pais || (result.components.find(c=>c.component_type==='country')?.value) || 'MX',
      es_predeterminada: !!b.is_default,
      punto_recoleccion: !!b.is_pickup_point,
      origen: 'sql+mongo',
      request_id: req.requestId,
      actor_id: req.user.sub ?? null,
      actor_role: req.user.role,
      created_at: new Date(),
      updated_at: new Date(),
    };
    await col('col_users_adress').insertOne(doc);
    result.mongo_ref = { collection: 'col_users_adress', etiqueta: doc.etiqueta };
  } catch (e) {
    result.mongo_ref = { error: e.message };
  }

  res.status(201).json(result);
  }));

router.patch('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tb_user_addresses WHERE "ID"=$1',[req.params.id], req.clientApp)).rows[0];
  if(!cur) throw new ApiError(404,'No encontrada');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const b=schema.partial().parse(req.body);
  const keys=['address_label','recipient_name','recipient_phone','delivery_instructions','latitude','longitude','is_default','status'].filter(k=>b[k]!==undefined);
  if(!keys.length) throw new ApiError(400,'Sin campos');
  const sets=keys.map((k,i)=>`"${k}"=$${i+1}`); const vals=keys.map(k=>b[k]); vals.push(req.params.id);
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  const row=await withAuditContext(ctx, async(c)=> (await c.query(`UPDATE tb_user_addresses SET ${sets.join(', ')}, "last_update"=NOW() WHERE "ID"=$${vals.length} RETURNING *`,vals)).rows[0]);
  res.json(row);
  }));

router.delete('/:id', requireAuth, asyncHandler(async (req,res)=>{
  const cur=(await query('SELECT * FROM tb_user_addresses WHERE "ID"=$1',[req.params.id], req.clientApp)).rows[0];
  if(!cur) throw new ApiError(404,'No encontrada');
  if(!['superadmin','admin'].includes(req.user.role) && String(cur.user_ID)!==String(req.user.sub)) throw new ApiError(403,'No tienes permisos');
  const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role,clientApp:req.clientApp};
  await withAuditContext(ctx, async(c)=>{ await c.query('DELETE FROM tbd_address_components WHERE "address_ID"=$1',[req.params.id]); await c.query('DELETE FROM tb_user_addresses WHERE "ID"=$1',[req.params.id]); });
  res.status(204).send();
  }));

module.exports = router;



