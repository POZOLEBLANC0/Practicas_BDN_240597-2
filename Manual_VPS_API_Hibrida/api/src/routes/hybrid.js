const express = require('express');
const { query } = require('../services/pg');
const { col } = require('../services/mongo');
const { asyncHandler, ApiError } = require('../utils/http');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/v1/users/:id/profile -> SQL (tb_users + tb_people) + Mongo (col_users_adress)
router.get('/users/:id/profile', requireAuth, asyncHandler(async (req, res) => {
  const id = req.params.id;
  const isSelf = String(req.user.sub) === String(id);
  if (!isSelf && !['superadmin','admin','support'].includes(req.user.role)) throw new ApiError(403,'No tienes permisos');
  const u = await query('SELECT "ID","email","nick","creation_date","last_update","last_login","status" FROM tb_users WHERE "ID"=$1', [id]);
  if (!u.rows[0]) throw new ApiError(404,'Usuario no encontrado');
  const p = await query('SELECT * FROM tb_people WHERE "user_ID"=$1 LIMIT 1', [id]);
  let addresses = [];
  try { addresses = await col('col_users_adress').find({ id_user: Number(id) }).sort({_id:-1}).toArray(); } catch (e) { addresses = []; }
  res.json({ user: u.rows[0], person: p.rows[0] || null, addresses, sources: { sql: ['tb_users','tb_people'], nosql: ['col_users_adress'] } });
}));

// GET /api/v1/products/:id/detail -> SQL + Mongo reviews + aggregation avg/count
router.get('/products/:id/detail', asyncHandler(async (req, res) => {
  const id = req.params.id;
  const pr = await query('SELECT * FROM tb_products WHERE "ID"=$1', [id]);
  if (!pr.rows[0]) throw new ApiError(404,'Producto no encontrado');
  const cats = await query(`SELECT c.* FROM tbc_categories c JOIN tbd_products_categorias pc ON pc."category_ID"=c."ID" WHERE pc."product_ID"=$1`, [id]);
  const providers = await query(`SELECT up."user_ID", up."type_ownership", u."nick" FROM tbd_products_users_providers up JOIN tb_users u ON u."ID"=up."user_ID" WHERE up."product_ID"=$1`, [id]);
  let reviews = []; let stats = { avg_rating: null, total_reviews: 0 };
  try {
    reviews = await col('col_products_reviews').find({ id_product: Number(id), activo: true }).sort({_id:-1}).limit(20).toArray();
    const agg = await col('col_products_reviews').aggregate([
      { $match: { id_product: Number(id), activo: true } },
      { $group: { _id: '$id_product', avg_rating: { $avg: '$rating' }, total_reviews: { $sum: 1 } } }
    ]).toArray();
    if (agg[0]) stats = { avg_rating: Number(agg[0].avg_rating?.toFixed?.(2) ?? agg[0].avg_rating), total_reviews: agg[0].total_reviews };
  } catch (e) { /* mongo unavailable */ }
  res.json({ product: pr.rows[0], categories: cats.rows, providers: providers.rows, reviews, review_stats: stats, sources: { sql: ['tb_products','tbc_categories','tbd_products_users_providers'], nosql: ['col_products_reviews'] } });
}));

// GET /api/v1/orders/:id/detail -> SQL (order + items) + Mongo (tracking)
router.get('/orders/:id/detail', requireAuth, asyncHandler(async (req, res) => {
  const id = req.params.id;
  const o = await query('SELECT * FROM tb_buyer_orders WHERE "ID"=$1', [id]);
  if (!o.rows[0]) throw new ApiError(404,'Pedido no encontrado');
  const order = o.rows[0];
  if (!['superadmin','admin','support'].includes(req.user.role) && String(order.seller_ID) !== String(req.user.sub)) {
    // allow buyer who owns payments? keep simple: deny others
    throw new ApiError(403,'No tienes permisos');
  }
  const items = await query('SELECT * FROM tbd_order_items WHERE "seller_order_ID"=$1 ORDER BY "ID"', [id]);
  const payments = await query('SELECT * FROM tb_payments WHERE "order_ID"=$1 ORDER BY "ID"', [id]);
  let tracking = [];
  try { tracking = await col('col_shipment_tracking').find({ id_order: Number(id) }).sort({_id:-1}).toArray(); } catch (e) { tracking = []; }
  res.json({ order, items: items.rows, payments: payments.rows, tracking, sources: { sql: ['tb_buyer_orders','tbd_order_items','tb_payments'], nosql: ['col_shipment_tracking'] } });
}));

module.exports = router;
