const express = require('express');
const { z } = require('zod');
const { ObjectId } = require('mongodb');
const { query } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const REVIEWS_COL = 'col_products_reviews';

function oid(id){ try { return new ObjectId(String(id)); } catch { throw new ApiError(400,'ID invalido'); } }

async function ensureBuyerBoughtAndReceivedProduct(userId, productId) {
  const r = await query(
    `SELECT o."ID" as order_id, o."fulfillment_status", oi."product_ID"
     FROM tb_buyer_orders o
     JOIN tbd_order_items oi ON oi."seller_order_ID" = o."ID"
     WHERE o."seller_ID" = $1 AND oi."product_ID" = $2
     ORDER BY o."ID" DESC LIMIT 10`,
    [userId, productId]
  );
  if (!r.rows.length) {
    throw new ApiError(403, 'Solo puedes resenar productos que hayas comprado');
  }
  const delivered = r.rows.find(x => String(x.fulfillment_status).toLowerCase() === 'delivered');
  if (!delivered) {
    throw new ApiError(409, 'Solo puedes resenar productos que ya hayas recibido (pedido entregado)');
  }
  return delivered;
}

const createSchema = z.object({
  product_id: z.coerce.number().int().min(1).optional(),
  product_ID: z.coerce.number().int().min(1).optional(),
  id_product: z.coerce.number().int().min(1).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comentario: z.string().min(3).max(1000),
  comment: z.string().min(3).max(1000).optional(),
  titulo: z.string().min(2).max(100).optional(),
  title: z.string().min(2).max(100).optional(),
});

// Guia Actividad 11: buyer registra resena en Mongo de un producto adquirido/entregado
router.post('/', requireAuth, requireRole('buyer','admin','superadmin'), asyncHandler(async (req, res) => {
  const b = createSchema.parse(req.body);
  const productId = b.product_id ?? b.product_ID ?? b.id_product;
  if (!productId) throw new ApiError(422, 'product_id es requerido');
  const comment = b.comentario || b.comment;
  if (!comment) throw new ApiError(422, 'comentario es requerido');

  // validar producto existe
  const prod = await query('SELECT "ID","name" FROM tb_products WHERE "ID"=$1', [productId]);
  if (!prod.rows[0]) throw new ApiError(404, 'Producto no encontrado');

  const deliveredOrder = await ensureBuyerBoughtAndReceivedProduct(req.user.sub, productId);

  // obtener id_people (requerido por validador Mongo)
  const person = await query('SELECT "person_ID" FROM tb_people WHERE "user_ID"=$1 ORDER BY "person_ID" DESC LIMIT 1', [req.user.sub]);
  if (!person.rows[0]?.person_ID) throw new ApiError(422, 'El usuario no tiene perfil en tb_people; no se puede registrar resena');
  const now = new Date();
  const doc = {
    id_product: Number(productId),
    id_user: Number(req.user.sub),
    id_people: Number(person.rows[0].person_ID),
    titulo: b.titulo || b.title || 'Resena de producto',
    rating: Number(b.rating),
    comentario: String(comment),
    estado_moderacion: 'pendiente',
    fecha: now,
    activo: true,
    origen_sql: 'tb_products',
  };
  const r = await col(REVIEWS_COL).insertOne(doc);
  res.status(201).json({ _id: r.insertedId, ...doc, message: 'Resena registrada en MongoDB (col_products_reviews) para producto comprado y entregado' });
}));

router.get('/', asyncHandler(async (req,res)=>{
  const {page,limit,offset}=parsePagination(req);
  const filter = {};
  if (req.query.product_id) filter.id_product = Number(req.query.product_id);
  if (req.query.user_id) filter.id_user = Number(req.query.user_id);
  const total = await col(REVIEWS_COL).countDocuments(filter);
  const data = await col(REVIEWS_COL).find(filter).sort({_id:-1}).skip(offset).limit(limit).toArray();
  res.json({ collection: REVIEWS_COL, data, page, limit, total });
}));

router.get('/:id', asyncHandler(async (req,res)=>{
  const doc = await col(REVIEWS_COL).findOne({_id: oid(req.params.id)});
  if(!doc) throw new ApiError(404,'Resena no encontrada');
  res.json(doc);
}));

module.exports = router;
