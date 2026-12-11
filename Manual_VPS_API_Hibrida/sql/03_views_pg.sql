-- 03_views_pg.sql - Vistas PostgreSQL 15 (migradas + lectura segura)
-- Generado para db_40080 / esquema public
BEGIN;

-- =========================================================
-- Vistas migradas desde MySQL (db_test_7b2111.sql)
-- Nota: mysql.role_edges no existe en PostgreSQL; se usa pg_auth_members/pg_roles.
-- =========================================================
DROP VIEW IF EXISTS public.vw_trazabilidad_productos CASCADE;
CREATE VIEW public.vw_trazabilidad_productos AS
SELECT
  p."ID" AS id,
  p."SKU" AS sku,
  p."name" AS name,
  b.db_user AS inserted_by,
  COALESCE(string_agg(DISTINCT r.rolname, ', ' ORDER BY r.rolname), 'Sin rol') AS roles,
  b.table_description,
  b.operation_date
FROM public.tb_products p
JOIN public.tb_logs b
  ON b.table_name = 'tb_products'
 AND b.table_operation = 'Create'
 AND (
      b.table_description LIKE '%' || p."ID"::text || '%'
   OR b.table_description LIKE '%' || p."SKU" || '%'
   OR b.table_description LIKE '%' || p."name" || '%'
 )
LEFT JOIN pg_roles u ON u.rolname = split_part(b.db_user, '@', 1)
LEFT JOIN pg_auth_members m ON m.member = u.oid
LEFT JOIN pg_roles r ON r.oid = m.roleid
GROUP BY p."ID", p."SKU", p."name", b.db_user, b.table_description, b.operation_date;

DROP VIEW IF EXISTS public.vw_trazabilidad_usuarios CASCADE;
CREATE VIEW public.vw_trazabilidad_usuarios AS
SELECT
  u."nick" AS nick,
  u."email" AS email,
  b.db_user AS inserted_by,
  COALESCE(string_agg(DISTINCT r.rolname, ', ' ORDER BY r.rolname), 'Sin rol') AS roles,
  b.table_description,
  b.operation_date
FROM public.tb_users u
JOIN public.tb_logs b
  ON b.table_name = 'tb_users'
 AND b.table_operation = 'Create'
 AND b.table_description LIKE '%' || u."nick" || '%'
 AND b.table_description LIKE '%' || u."email" || '%'
LEFT JOIN pg_roles ur ON ur.rolname = split_part(b.db_user, '@', 1)
LEFT JOIN pg_auth_members m ON m.member = ur.oid
LEFT JOIN pg_roles r ON r.oid = m.roleid
GROUP BY u."nick", u."email", b.db_user, b.table_description, b.operation_date
ORDER BY b.operation_date;

-- =========================================================
-- Vistas de lectura segura por tabla (cobertura 25/25)
-- =========================================================
DROP VIEW IF EXISTS public."vw_tb_buyer_orders" CASCADE;
CREATE VIEW public."vw_tb_buyer_orders" AS SELECT "ID", "seller_ID", "subtotal", "shipping_cost", "fulfillment_status", "status", "creation_date", "last_update" FROM public."tb_buyer_orders";

DROP VIEW IF EXISTS public."vw_tb_carts" CASCADE;
CREATE VIEW public."vw_tb_carts" AS SELECT "ID", "user_ID", "status", "creation_date", "last_update" FROM public."tb_carts";

DROP VIEW IF EXISTS public."vw_tb_logs" CASCADE;
CREATE VIEW public."vw_tb_logs" AS SELECT "ID", "table_name", "table_operation", "db_user", "operation_date", "table_description", "operation_status", "request_id", "actor_id", "actor_role", "record_id", "ip", "endpoint", "http_status", "before_data", "after_data", "outcome", "source" FROM public."tb_logs";

DROP VIEW IF EXISTS public."vw_tb_order_cancellations" CASCADE;
CREATE VIEW public."vw_tb_order_cancellations" AS SELECT "ID", "order_ID", "reason", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_order_cancellations";

DROP VIEW IF EXISTS public."vw_tb_payment_methods" CASCADE;
CREATE VIEW public."vw_tb_payment_methods" AS SELECT "ID", "user_ID", "name", "description", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_payment_methods";

DROP VIEW IF EXISTS public."vw_tb_payment_transaction" CASCADE;
CREATE VIEW public."vw_tb_payment_transaction" AS SELECT "ID", "payment_ID", "transaction_ref", "amount", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_payment_transaction";

DROP VIEW IF EXISTS public."vw_tb_payments" CASCADE;
CREATE VIEW public."vw_tb_payments" AS SELECT "ID", "order_ID", "user_payment_method_ID", "amount", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_payments";

DROP VIEW IF EXISTS public."vw_tb_people" CASCADE;
CREATE VIEW public."vw_tb_people" AS SELECT "person_ID", "user_ID", "courtesy_title", "given_names", "family_names", "birth_date", "gender", "country_code", "phone", "status", "creation_date", "last_update" FROM public."tb_people";

DROP VIEW IF EXISTS public."vw_tb_products" CASCADE;
CREATE VIEW public."vw_tb_products" AS SELECT "ID", "SKU", "name", "description", "current_price", "current_stock", "status", "creation_date", "last_update" FROM public."tb_products";

DROP VIEW IF EXISTS public."vw_tb_refunds" CASCADE;
CREATE VIEW public."vw_tb_refunds" AS SELECT "ID", "order_ID", "reason", "amount", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_refunds";

DROP VIEW IF EXISTS public."vw_tb_returns" CASCADE;
CREATE VIEW public."vw_tb_returns" AS SELECT "ID", "order_ID", "reason", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_returns";

DROP VIEW IF EXISTS public."vw_tb_shipments" CASCADE;
CREATE VIEW public."vw_tb_shipments" AS SELECT "ID", "order_ID", "address_ID", "carrier", "tracking_number", "status", "creation_date", "created_at", "created_by", "last_update" FROM public."tb_shipments";

DROP VIEW IF EXISTS public."vw_tb_user_addresses" CASCADE;
CREATE VIEW public."vw_tb_user_addresses" AS SELECT "ID", "user_ID", "address_label", "recipient_name", "recipient_phone", "delivery_instructions", "latitude", "longitude", "is_default", "status", "creation_date", "last_update" FROM public."tb_user_addresses";

DROP VIEW IF EXISTS public."vw_tb_users" CASCADE;
CREATE VIEW public."vw_tb_users" AS SELECT "ID", "email", "nick", "creation_date", "last_update", "last_login", "status" FROM public."tb_users";

DROP VIEW IF EXISTS public."vw_tbc_categories" CASCADE;
CREATE VIEW public."vw_tbc_categories" AS SELECT "ID", "name", "description", "sup_id_category", "status", "creation_date", "last_update" FROM public."tbc_categories";

DROP VIEW IF EXISTS public."vw_tbc_payment_methods_types" CASCADE;
CREATE VIEW public."vw_tbc_payment_methods_types" AS SELECT "ID", "code", "description", "status", "creation_date", "last_update" FROM public."tbc_payment_methods_types";

DROP VIEW IF EXISTS public."vw_tbd_address_components" CASCADE;
CREATE VIEW public."vw_tbd_address_components" AS SELECT "ID", "address_ID", "value", "component_type", "status", "address_sup_ID", "creation_date", "last_update" FROM public."tbd_address_components";

DROP VIEW IF EXISTS public."vw_tbd_cancellation_items" CASCADE;
CREATE VIEW public."vw_tbd_cancellation_items" AS SELECT "cancellation_ID", "product_ID", "quantity", "creation_date", "created_at", "created_by", "last_update" FROM public."tbd_cancellation_items";

DROP VIEW IF EXISTS public."vw_tbd_carts_items" CASCADE;
CREATE VIEW public."vw_tbd_carts_items" AS SELECT "cart_ID", "provider_ID", "product_ID", "quantity", "creation_date" FROM public."tbd_carts_items";

DROP VIEW IF EXISTS public."vw_tbd_order_items" CASCADE;
CREATE VIEW public."vw_tbd_order_items" AS SELECT "ID", "seller_order_ID", "product_ID", "provider_ID", "product_name", "quantity", "unit_price", "subtotal", "creation_date" FROM public."tbd_order_items";

DROP VIEW IF EXISTS public."vw_tbd_products_categorias" CASCADE;
CREATE VIEW public."vw_tbd_products_categorias" AS SELECT "product_ID", "category_ID", "status", "creation_date", "last_update" FROM public."tbd_products_categorias";

DROP VIEW IF EXISTS public."vw_tbd_products_users_providers" CASCADE;
CREATE VIEW public."vw_tbd_products_users_providers" AS SELECT "user_ID", "product_ID", "type_ownership", "status", "avalaible_date", "creation_date", "last_update" FROM public."tbd_products_users_providers";

DROP VIEW IF EXISTS public."vw_tbd_return_items" CASCADE;
CREATE VIEW public."vw_tbd_return_items" AS SELECT "return_ID", "product_ID", "quantity", "creation_date", "created_at", "created_by", "last_update" FROM public."tbd_return_items";

DROP VIEW IF EXISTS public."vw_tbd_user_payment_methods" CASCADE;
CREATE VIEW public."vw_tbd_user_payment_methods" AS SELECT "ID", "user_ID", "payment_method_type_ID", "provider", "provider_method_ref", "label", "last_four", "is_default", "status", "creation_date", "last_update" FROM public."tbd_user_payment_methods";

DROP VIEW IF EXISTS public."vw_tbd_users_wishlist_products" CASCADE;
CREATE VIEW public."vw_tbd_users_wishlist_products" AS SELECT "user_ID", "product_ID", "status", "creation_date", "last_update" FROM public."tbd_users_wishlist_products";


-- =========================================================
-- Vistas enriquecidas (lectura segura) para catálogo, pedidos y pagos
-- =========================================================
DROP VIEW IF EXISTS public.vw_catalog_products CASCADE;
CREATE VIEW public.vw_catalog_products AS
SELECT
  p."ID" AS product_id,
  p."SKU",
  p."name",
  p."description",
  p."current_price",
  p."current_stock",
  p."status" AS product_status,
  c."ID" AS category_id,
  c."name" AS category_name,
  prov."user_ID" AS seller_id,
  u."nick" AS seller_nick,
  prov."type_ownership",
  prov."avalaible_date"
FROM public.tb_products p
LEFT JOIN public.tbd_products_categorias pc ON pc."product_ID" = p."ID"
LEFT JOIN public.tbc_categories c ON c."ID" = pc."category_ID"
LEFT JOIN public.tbd_products_users_providers prov ON prov."product_ID" = p."ID"
LEFT JOIN public.tb_users u ON u."ID" = prov."user_ID";

DROP VIEW IF EXISTS public.vw_orders_detail CASCADE;
CREATE VIEW public.vw_orders_detail AS
SELECT
  o."ID" AS order_id,
  o."seller_ID",
  su."nick" AS seller_nick,
  o."subtotal",
  o."shipping_cost",
  o."fulfillment_status",
  o."status" AS order_status,
  o."creation_date",
  o."last_update",
  oi."ID" AS order_item_id,
  oi."product_ID",
  oi."provider_ID",
  oi."product_name",
  oi."quantity",
  oi."unit_price",
  oi."subtotal" AS item_subtotal
FROM public.tb_buyer_orders o
LEFT JOIN public.tb_users su ON su."ID" = o."seller_ID"
LEFT JOIN public.tbd_order_items oi ON oi."seller_order_ID" = o."ID";

DROP VIEW IF EXISTS public.vw_payments_detail CASCADE;
CREATE VIEW public.vw_payments_detail AS
SELECT
  pay."ID" AS payment_id,
  pay."order_ID",
  pay."user_payment_method_ID",
  pay."amount",
  pay."status" AS payment_status,
  pay."creation_date" AS payment_date,
  pt."ID" AS transaction_id,
  pt."transaction_ref",
  pt."amount" AS transaction_amount,
  pt."status" AS transaction_status,
  upm."user_ID",
  upm."provider" AS payment_provider,
  upm."label" AS payment_label,
  upm."last_four",
  pmt."code" AS payment_method_type
FROM public.tb_payments pay
LEFT JOIN public.tb_payment_transaction pt ON pt."payment_ID" = pay."ID"
LEFT JOIN public.tbd_user_payment_methods upm ON upm."ID" = pay."user_payment_method_ID"
LEFT JOIN public.tbc_payment_methods_types pmt ON pmt."ID" = upm."payment_method_type_ID";

-- Alias solicitado (ejemplo del enunciado)
DROP VIEW IF EXISTS public.vw_users CASCADE;
CREATE VIEW public.vw_users AS
SELECT "ID","email","nick","creation_date","last_update","last_login","status" FROM public.tb_users;

COMMIT;