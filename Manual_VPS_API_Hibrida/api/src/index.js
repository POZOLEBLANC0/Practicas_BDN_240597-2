require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PORT } = require('./config/env');
const { connectMongo } = require('./services/mongo');
const { ping: pingPg } = require('./services/pg');
const { requestContext } = require('./middleware/requestContext');
const { optionalAuth } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');
const openapi = require('./docs/openapi');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(requestContext);
app.use(optionalAuth);

app.get('/health', async (_req, res) => {
  const status = { ok: true, service: 'utxj-ecommerce-hybrid-api', ts: new Date().toISOString() };
  try { await pingPg(); status.postgres = 'up'; } catch (e) { status.postgres = 'down'; status.ok = false; }
  try { await connectMongo(); const { ping } = require('./services/mongo'); await ping(); status.mongodb = 'up'; } catch (e) { status.mongodb = 'down'; status.ok = false; }
  res.status(status.ok ? 200 : 503).json(status);
});

app.get('/openapi.json', (_req, res) => res.json(openapi));
app.use('/docs', require('swagger-ui-express').serve, require('swagger-ui-express').setup(openapi));

const api = express.Router();
api.use('/auth', require('./routes/auth'));
api.use('/users', require('./routes/users'));
api.use('/people', require('./routes/people.routes'));
api.use('/products', require('./routes/products'));
api.use('/categories', require('./routes/categories'));
api.use('/carts', require('./routes/carts'));
api.use('/addresses', require('./routes/addresses'));
api.use('/people', require('./routes/people'));
api.use('/returns', require('./routes/returns'));
api.use('/orders', require('./routes/orders'));
api.use('/', require('./routes/purchaseWorkflows'));
api.use('/payments', require('./routes/payments'));
api.use('/payment-methods', require('./routes/paymentMethods'));
api.use('/users/payment-methods', require('./routes/paymentMethods')); // alias guia
api.use('/shipments', require('./routes/shipments'));
api.use('/reviews', require('./routes/reviews'));
api.use('/cancellations', require('./routes/cancellations'));
api.use('/catalog', require('./routes/catalog'));
api.use('/', require('./routes/nosql'));
api.use('/', require('./routes/hybrid'));
api.use('/logs', require('./routes/logs'));

app.use('/api/v1', api);
app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectMongo();
  app.listen(PORT, () => console.log(`[api] listening on http://0.0.0.0:${PORT} (docs: /docs)`));
}

start().catch((e) => { console.error('Failed to start', e); process.exit(1); });

module.exports = app;





