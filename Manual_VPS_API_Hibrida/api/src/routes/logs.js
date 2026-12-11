const express = require('express');
const { query } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const LOG_ROLES = ['superadmin','admin','support'];

router.get('/sql', requireAuth, requireRole(LOG_ROLES), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const params=[]; const wh=[];
  if(req.query.request_id){ params.push(req.query.request_id); wh.push(`"request_id"=$${params.length}`); }
  if(req.query.table_name){ params.push(req.query.table_name); wh.push(`"table_name"=$${params.length}`); }
  if(req.query.actor_id){ params.push(req.query.actor_id); wh.push(`"actor_id"=$${params.length}`); }
  const where = wh.length ? 'WHERE '+wh.join(' AND ') : '';
  const total = await query(`SELECT COUNT(*)::int total FROM tb_logs ${where}`, params);
  const data = await query(`SELECT * FROM tb_logs ${where} ORDER BY "operation_date" DESC NULLS LAST, "ID" DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,limit,offset]);
  res.json({source:'postgresql', data:data.rows, page, limit, total: total.rows[0].total});
}));

router.get('/nosql', requireAuth, requireRole(LOG_ROLES), asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const filter={};
  if(req.query.request_id) filter.request_id = req.query.request_id;
  if(req.query.coleccion) filter.coleccion = req.query.coleccion;
  if(req.query.usuario) filter.usuario = req.query.usuario;
  const total = await col('col_logs').countDocuments(filter);
  const data = await col('col_logs').find(filter).sort({fecha_hora:-1, _id:-1}).skip(offset).limit(limit).toArray();
  res.json({source:'mongodb', data, page, limit, total});
}));

router.get('/', requireAuth, requireRole(LOG_ROLES), asyncHandler(async (req,res)=>{
  const {page,limit}=parsePagination(req);
  // fetch a window from both and merge chronologically
  const fetchN = Math.min(200, limit * page);
  const sql = await query(`SELECT "ID"::text as id, 'sql' as engine, "operation_date" as ts, "table_operation" as operation, "table_name" as resource, "request_id", "actor_id", "actor_role", "outcome", "http_status", "source", "table_description" as description FROM tb_logs ORDER BY "operation_date" DESC NULLS LAST, "ID" DESC LIMIT $1`, [fetchN]);
  const mongoDocs = await col('col_logs').find({}).sort({fecha_hora:-1,_id:-1}).limit(fetchN).toArray();
  const mongo = mongoDocs.map(d=>({id:String(d._id), engine:'mongo', ts:d.fecha_hora, operation:d.operacion, resource:d.coleccion, request_id:d.request_id||d.correlation_id||null, actor_id:d.actor_id??null, actor_role:d.actor_role||d.rol||null, outcome:d.outcome||(d.estado==='exitoso'?'success':d.estado==='denegado'?'denied':'error'), http_status:d.http_status??null, source:d.source||'mongo', description:d.descripcion}));
  const merged = [...sql.rows, ...mongo].sort((a,b)=> new Date(b.ts||0)-new Date(a.ts||0));
  const start=(page-1)*limit;
  res.json({source:'hybrid', page, limit, total: merged.length, data: merged.slice(start,start+limit)});
}));

router.get('/requests/:requestId', requireAuth, requireRole(LOG_ROLES), asyncHandler(async (req,res)=>{
  const requestId = req.params.requestId;
  const sql = await query('SELECT * FROM tb_logs WHERE "request_id"=$1 ORDER BY "operation_date" ASC, "ID" ASC', [requestId]);
  const mongo = await col('col_logs').find({ $or:[{request_id:requestId},{correlation_id:requestId}] }).sort({fecha_hora:1,_id:1}).toArray();
  res.json({request_id:requestId, sql:{count:sql.rows.length, data:sql.rows}, mongo:{count:mongo.length, data:mongo}, correlated: (sql.rows.length + mongo.length) > 0});
}));

router.get('/statistics', requireAuth, requireRole(LOG_ROLES), asyncHandler(async (req,res)=>{
  const sqlTotal = await query('SELECT COUNT(*)::int total FROM tb_logs');
  const byOp = await query(`SELECT "table_operation" as op, COUNT(*)::int total FROM tb_logs GROUP BY "table_operation" ORDER BY total DESC`);
  const bySource = await query(`SELECT COALESCE("source",'unknown') as source, COUNT(*)::int total FROM tb_logs GROUP BY "source" ORDER BY total DESC`);
  let mongoTotal=0, mongoByOp=[], mongoByOutcome=[];
  try {
    mongoTotal = await col('col_logs').countDocuments({});
    mongoByOp = await col('col_logs').aggregate([{$group:{_id:'$operacion', total:{$sum:1}}},{$sort:{total:-1}}]).toArray();
    mongoByOutcome = await col('col_logs').aggregate([{$group:{_id:'$estado', total:{$sum:1}}},{$sort:{total:-1}}]).toArray();
  } catch(e) { /* ignore */ }
  res.json({
    sql: { total: sqlTotal.rows[0].total, by_operation: byOp.rows, by_source: bySource.rows },
    mongo: { total: mongoTotal, by_operation: mongoByOp, by_outcome: mongoByOutcome },
    generated_at: new Date().toISOString()
  });
}));

module.exports = router;
