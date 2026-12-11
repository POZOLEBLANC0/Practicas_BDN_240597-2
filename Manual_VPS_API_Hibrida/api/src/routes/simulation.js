const express = require('express');
const { z } = require('zod');
const { faker } = require('@faker-js/faker');
const { v4: uuidv4 } = require('uuid');
const { withRequestContext, query } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');
const { hashPassword } = require('../utils/auth');

const router = express.Router();
router.use(requireAuth, requireRole('superadmin'));

const jobs = new Map();

function params(req) {
  const schema = z.object({
    count: z.coerce.number().int().min(1).max(5000).default(10),
    seed: z.coerce.number().int().optional(),
    batchSize: z.coerce.number().int().min(1).max(500).default(50)
  });
  return schema.parse(req.body || {});
}

function makeJob(type, count) {
  const id = uuidv4();
  const job = { id, type, status: 'running', count, created: 0, errors: 0, started_at: new Date().toISOString(), finished_at: null, duration_ms: null, error_samples: [] };
  jobs.set(id, job);
  return job;
}
function finishJob(job, started) { job.status = job.errors > 0 && job.created === 0 ? 'failed' : 'completed'; job.finished_at = new Date().toISOString(); job.duration_ms = Date.now()-started; }

async function simUsers({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  let created=0, errors=0; const samples=[];
  for (let i=0;i<count;i+=batchSize){
    const n=Math.min(batchSize,count-i);
    for(let j=0;j<n;j++){
      try{
        const nick = (faker.internet.username() + '_' + faker.string.alphanumeric(6)).slice(0,50);
        const email = faker.string.alphanumeric(8).toLowerCase() + '.' + Date.now() + '.' + i+j + '@sim.utxj.mx';
        const pwd = await hashPassword('Sim12345!');
        await withRequestContext(ctx, async(c)=>{
          await c.query(`INSERT INTO tb_users (email,nick,password,status) VALUES ($1,$2,$3,true)`,[email,nick,pwd]);
        });
        created++;
      }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
    }
  }
  return {created, errors, error_samples:samples};
}

async function simProducts({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  // ensure at least one seller exists
  const u = await query('SELECT "ID" FROM tb_users ORDER BY "ID" DESC LIMIT 1');
  const sellerId = u.rows[0]?.ID || 1;
  let created=0, errors=0; const samples=[];
  for (let i=0;i<count;i+=batchSize){
    const n=Math.min(batchSize,count-i);
    for(let j=0;j<n;j++){
      try{
        const sku = 'SIM-' + faker.string.alphanumeric(10).toUpperCase();
        const name = faker.commerce.productName().slice(0,120);
        const price = Number(faker.commerce.price({min:10,max:5000,dec:2}));
        const stock = faker.number.int({min:0,max:500});
        await withRequestContext(ctx, async(c)=>{
          const p = (await c.query(`INSERT INTO tb_products ("SKU","name","description","current_price","current_stock","status") VALUES ($1,$2,$3,$4,$5,true) RETURNING "ID"`,[sku,name,faker.commerce.productDescription(),price,stock])).rows[0];
          await c.query(`INSERT INTO tbd_products_users_providers ("user_ID","product_ID","type_ownership","status","avalaible_date") VALUES ($1,$2,'Owner',true,NOW()) ON CONFLICT DO NOTHING`,[sellerId,p.ID]);
        });
        created++;
      }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
    }
  }
  return {created, errors, error_samples:samples};
}

async function simOrders({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  const sellers = await query('SELECT "ID" FROM tb_users ORDER BY "ID" ASC LIMIT 50');
  const prods = await query('SELECT "ID","name","current_price" FROM tb_products ORDER BY "ID" DESC LIMIT 200');
  if(!sellers.rows.length || !prods.rows.length) throw new ApiError(409,'Se requieren usuarios y productos para simular pedidos');
  let created=0, errors=0; const samples=[];
  for(let i=0;i<count;i++){
    try{
      const seller = faker.helpers.arrayElement(sellers.rows);
      const p1 = faker.helpers.arrayElement(prods.rows);
      const qty = faker.number.int({min:1,max:5});
      const unit = Number(p1.current_price || 100);
      const subtotal = unit*qty;
      await withRequestContext(ctx, async(c)=>{
        const o=(await c.query(`INSERT INTO tb_buyer_orders ("seller_ID","subtotal","shipping_cost","fulfillment_status","status") VALUES ($1,$2,$3,'Pending',true) RETURNING "ID"`,[seller.ID,subtotal,0])).rows[0];
        await c.query(`INSERT INTO tbd_order_items ("seller_order_ID","product_ID","provider_ID","product_name","quantity","unit_price","subtotal") VALUES ($1,$2,$3,$4,$5,$6,$7)`,[o.ID,p1.ID,seller.ID,p1.name,qty,unit,subtotal]);
      });
      created++;
    }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
  }
  return {created, errors, error_samples:samples};
}

async function simAddresses({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  const users = await query('SELECT "ID" FROM tb_users ORDER BY "ID" DESC LIMIT 500');
  const people = await query('SELECT person_ID, user_ID FROM tb_people ORDER BY person_ID DESC LIMIT 500');
  if(!users.rows.length) throw new ApiError(409,'Se requieren usuarios para simular direcciones');
  let created=0, errors=0; const samples=[];
  for(let i=0;i<count;i++){
    try{
      const u = faker.helpers.arrayElement(users.rows);
      const person = people.rows.find(p=>String(p.user_id)===String(u.ID)) || people.rows[0] || {person_id: u.ID};
      const now=new Date();
      const doc={ id_user:Number(u.ID), id_people:Number(person.person_id||u.ID), nombre_completo:faker.person.fullName().slice(0,120), calle:faker.location.street().slice(0,150), numero_exterior:String(faker.number.int({min:1,max:9999})), numero_interior:null, colonia:faker.location.county().slice(0,100), ciudad:faker.location.city().slice(0,80), estado:faker.location.state().slice(0,80), codigo_postal:String(faker.number.int({min:10000,max:99999})), pais:'MEX', tipo_direccion:faker.helpers.arrayElement(['domicilio','entrega','facturacion','oficina']), activa:true, fecha_creacion:now, fecha_actualizacion:now, origen_sql:'tb_users'};
      await col('col_users_adress').insertOne(doc); created++;
    }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
  }
  return {created, errors, error_samples:samples};
}

async function simReviews({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  const users = await query('SELECT "ID" FROM tb_users ORDER BY "ID" DESC LIMIT 500');
  const prods = await query('SELECT "ID" FROM tb_products ORDER BY "ID" DESC LIMIT 500');
  if(!users.rows.length || !prods.rows.length) throw new ApiError(409,'Se requieren usuarios y productos para simular reseñas');
  let created=0, errors=0; const samples=[];
  for(let i=0;i<count;i++){
    try{
      const u=faker.helpers.arrayElement(users.rows); const p=faker.helpers.arrayElement(prods.rows);
      const doc={id_product:Number(p.ID), id_user:Number(u.ID), id_people:Number(u.ID), titulo:faker.lorem.sentence(3).slice(0,100), rating:faker.number.int({min:1,max:5}), comentario:faker.lorem.sentences(2).slice(0,500), estado_moderacion:faker.helpers.arrayElement(['pendiente','aprobado','rechazado']), fecha:new Date(), activo:true, origen_sql:'tb_products'};
      await col('col_products_reviews').insertOne(doc); created++;
    }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
  }
  return {created, errors, error_samples:samples};
}

async function simTracking({count, seed, batchSize}, ctx) {
  if (seed !== undefined) faker.seed(seed);
  const orders = await query('SELECT "ID","seller_ID" FROM tb_buyer_orders ORDER BY "ID" DESC LIMIT 500');
  if(!orders.rows.length) throw new ApiError(409,'Se requieren pedidos para simular tracking');
  let created=0, errors=0; const samples=[];
  for(let i=0;i<count;i++){
    try{
      const o=faker.helpers.arrayElement(orders.rows); const now=new Date();
      const doc={id_order:Number(o.ID), id_user:Number(o.seller_ID), id_people:Number(o.seller_ID), tracking_number:'SIM-'+faker.string.alphanumeric(10).toUpperCase(), paqueteria:faker.helpers.arrayElement(['DHL','FedEx','Estafeta','UPS']), estado:faker.helpers.arrayElement(['pendiente','en_transito','entregado']), fecha_envio:now, fecha_entrega:null, historial:[{fecha:now, estado:'pendiente', descripcion:'Guía creada (simulación)', ubicacion:faker.location.city().slice(0,100)}], direccion_entrega:{ciudad:faker.location.city().slice(0,80), estado:faker.location.state().slice(0,80), codigo_postal:String(faker.number.int({min:10000,max:99999})), pais:'MEX'}, observaciones:'simulación', origen_sql:'tb_buyer_orders'};
      await col('col_shipment_tracking').insertOne(doc); created++;
    }catch(e){ errors++; if(samples.length<5) samples.push(e.message); }
  }
  return {created, errors, error_samples:samples};
}

async function runJob(job, fn, body, ctx){ const t=Date.now(); try{ const r=await fn(params({body}), ctx); Object.assign(job,r);}catch(e){ job.errors++; job.error_samples=[e.message]; } finally{ finishJob(job,t);} return job; }

router.post('/users', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('users',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simUsers, req, ctx); res.status(201).json(job); }));
router.post('/products', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('products',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simProducts, req, ctx); res.status(201).json(job); }));
router.post('/orders', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('orders',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simOrders, req, ctx); res.status(201).json(job); }));
router.post('/addresses', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('addresses',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simAddresses, req, ctx); res.status(201).json(job); }));
router.post('/reviews', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('reviews',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simReviews, req, ctx); res.status(201).json(job); }));
router.post('/shipment-tracking', asyncHandler(async (req,res)=>{ const p=params(req); const job=makeJob('shipment-tracking',p.count); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role}; await runJob(job, simTracking, req, ctx); res.status(201).json(job); }));

router.post('/full', asyncHandler(async (req,res)=>{
  const p=params(req); const ctx={requestId:req.requestId,actorId:req.user.sub,actorRole:req.user.role};
  const job=makeJob('full', p.count); job.steps=[];
  res.status(202).json({jobId: job.id, status: job.status, message:'Simulación full iniciada'});
  const t=Date.now();
  (async()=>{
    const steps=[['users',simUsers],['products',simProducts],['orders',simOrders],['addresses',simAddresses],['reviews',simReviews],['shipment-tracking',simTracking]];
    for(const [name,fn] of steps){
      try{ const r=await fn(p,ctx); job.steps.push({name,...r}); job.created += r.created||0; job.errors += r.errors||0; }
      catch(e){ job.steps.push({name,error:e.message}); job.errors++; }
    }
    finishJob(job,t);
  })().catch(e=>{ job.status='failed'; job.error_samples=[e.message]; job.finished_at=new Date().toISOString(); });
}));

router.get('/jobs/:id', asyncHandler(async (req,res)=>{
  const job=jobs.get(req.params.id); if(!job) throw new ApiError(404,'Job no encontrado'); res.json(job);
}));

router.get('/statistics', asyncHandler(async (req,res)=>{
  const [users,products,orders,addresses,reviews,tracking] = await Promise.all([
    query('SELECT COUNT(*)::int c FROM tb_users'),
    query('SELECT COUNT(*)::int c FROM tb_products'),
    query('SELECT COUNT(*)::int c FROM tb_buyer_orders'),
    col('col_users_adress').countDocuments().catch(()=>0),
    col('col_products_reviews').countDocuments().catch(()=>0),
    col('col_shipment_tracking').countDocuments().catch(()=>0),
  ]);
  res.json({sql:{users:users.rows[0].c, products:products.rows[0].c, orders:orders.rows[0].c}, mongo:{addresses,reviews,shipment_tracking:tracking}, jobs:[...jobs.values()].slice(-10)});
}));

module.exports = router;
