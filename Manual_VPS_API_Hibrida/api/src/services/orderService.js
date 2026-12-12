const { ApiError } = require('../utils/http');

function cents(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new ApiError(400, 'Precio inválido en el catálogo');
  return Math.round(amount * 100);
}

async function createOrder(client, { userId, items, shippingCost = 0, actorId }) {
  if (!items.length) throw new ApiError(400, 'El carrito no contiene productos');

  const seenItems = new Set();
  const resolvedItems = [];
  const sortedItems = [...items].sort((a, b) =>
    Number(a.product_ID) - Number(b.product_ID) || Number(a.provider_ID) - Number(b.provider_ID)
  );
  for (const item of sortedItems) {
    const key = `${item.product_ID}:${item.provider_ID}`;
    if (seenItems.has(key)) throw new ApiError(422, 'No repitas un producto del mismo proveedor');
    seenItems.add(key);

    const result = await client.query(
      `SELECT p."ID", p."name", p."current_price", p."current_stock", p."status",
              provider."status" AS provider_status
       FROM tb_products p
       JOIN tbd_products_users_providers provider
         ON provider."product_ID"=p."ID" AND provider."user_ID"=$2
       WHERE p."ID"=$1
       FOR UPDATE OF p, provider`,
      [item.product_ID, item.provider_ID]
    );
    const product = result.rows[0];
    if (!product) throw new ApiError(409, `El producto ${item.product_ID} no está disponible con ese proveedor`);
    resolvedItems.push({
      product_ID: product.ID,
      provider_ID: item.provider_ID,
      product_name: product.name,
      quantity: item.quantity,
      unit_price: cents(product.current_price),
      stock: product.current_stock,
      product_active: product.status,
      provider_active: product.provider_status,
    });
  }

  const subtotalCents = resolvedItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const shippingCents = cents(shippingCost);
  const productQuantities = new Map();
  for (const item of resolvedItems) {
    productQuantities.set(item.product_ID, (productQuantities.get(item.product_ID) || 0) + item.quantity);
  }
  const insufficientStockProducts = new Set(
    resolvedItems
      .filter(item => productQuantities.get(item.product_ID) > item.stock)
      .map(item => item.product_ID)
  );
  const unavailable = resolvedItems.filter(item =>
    !item.product_active || !item.provider_active || insufficientStockProducts.has(item.product_ID)
  );
  const isAvailable = unavailable.length === 0;
  const orderResult = await client.query(
    `INSERT INTO tb_buyer_orders ("seller_ID","subtotal","shipping_cost","fulfillment_status","status","payment_status")
     VALUES ($1,$2,$3,$4,$5,'pending') RETURNING *`,
    [userId, subtotalCents / 100, shippingCents / 100, isAvailable ? 'Pending' : 'Canceled', isAvailable]
  );
  const order = orderResult.rows[0];
  const createdItems = [];

  for (const item of resolvedItems) {
    if (isAvailable) {
      const stockUpdate = await client.query(
        `UPDATE tb_products SET "current_stock"="current_stock"-$1, "last_update"=NOW()
         WHERE "ID"=$2 AND "status"=TRUE AND "current_stock">=$1 RETURNING "ID"`,
        [item.quantity, item.product_ID]
      );
      if (!stockUpdate.rows[0]) throw new ApiError(409, `Inventario insuficiente para el producto ${item.product_ID}`);
    }
    const inserted = await client.query(
      `INSERT INTO tbd_order_items ("seller_order_ID","product_ID","provider_ID","product_name","quantity","unit_price")
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [order.ID, item.product_ID, item.provider_ID, item.product_name, item.quantity, item.unit_price / 100]
    );
    createdItems.push(inserted.rows[0]);
  }

  let cancellation = null;
  if (!isAvailable) {
    const reasons = unavailable.map(item => `${item.product_name} (ID ${item.product_ID})`).join(', ');
    const cancellationResult = await client.query(
      `INSERT INTO tb_order_cancellations ("order_ID","reason","status","created_by")
       VALUES ($1,$2,TRUE,$3) RETURNING *`,
      [order.ID, `Falta de inventario o producto inactivo: ${reasons}`, String(actorId)]
    );
    cancellation = cancellationResult.rows[0];
    const cancellationQuantities = new Map();
    for (const item of resolvedItems) {
      cancellationQuantities.set(item.product_ID, (cancellationQuantities.get(item.product_ID) || 0) + item.quantity);
    }
    for (const [productId, quantity] of cancellationQuantities) {
      await client.query(
        `INSERT INTO tbd_cancellation_items ("cancellation_ID","product_ID","quantity","created_by")
         VALUES ($1,$2,$3,$4)`,
        [cancellation.ID, productId, quantity, String(actorId)]
      );
    }
  }

  const unavailableByProduct = new Map();
  for (const item of unavailable) {
    const aggregate = unavailableByProduct.get(item.product_ID) || {
      product_ID: item.product_ID,
      product_name: item.product_name,
      requested: 0,
      available: item.stock,
    };
    aggregate.requested += item.quantity;
    aggregate.available = Math.min(aggregate.available, item.stock);
    unavailableByProduct.set(item.product_ID, aggregate);
  }
  const orderWithItems = { ...order, items: createdItems };
  return {
    ...orderWithItems,
    order: orderWithItems,
    inventory_status: isAvailable ? 'reserved' : 'rejected',
    unavailable_items: [...unavailableByProduct.values()],
    cancellation,
  };
}

module.exports = { createOrder };
