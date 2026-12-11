# Matriz de Cobertura - Unidad 3 (SQL + NoSQL)

## 1) Tablas SQL (25/25)
| # | Tabla SQL | Endpoint(s) REST | Métodos HTTP | CRUD | Roles permitidos |
|---:|---|---|---|---|---|
| 1 | `tb_users` | `/api/v1/users`, `/api/v1/catalog/tb_users` | GET,POST,PATCH,DELETE | C,R,U,D | admin/superadmin (CRUD); support (R); self (R/PATCH limitado) |
| 2 | `tb_people` | `/api/v1/catalog/tb_people` | GET,POST,PATCH,DELETE | C,R,U,D | superadmin/admin/support/seller/buyer (R); admin/support/buyer (W) |
| 3 | `tb_products` | `/api/v1/products`, `/api/v1/catalog/tb_products` | GET,POST,PATCH,DELETE | C,R,U,D | público (R); seller/admin/superadmin (C/U/D, ownership seller) |
| 4 | `tbc_categories` | `/api/v1/categories`, `/api/v1/catalog/tbc_categories` | GET,POST,PATCH,DELETE | C,R,U,D | público (R); admin/superadmin (C/U/D) |
| 5 | `tbd_products_categorias` | `/api/v1/catalog/tbd_products_categorias` | GET,POST,PATCH,DELETE | C,R,U,D | público (R); admin/seller (W) |
| 6 | `tbd_products_users_providers` | `/api/v1/catalog/tbd_products_users_providers` | GET,POST,PATCH,DELETE | C,R,U,D | público (R); admin/seller (W) |
| 7 | `tbc_payment_methods_types` | `/api/v1/catalog/tbc_payment_methods_types` | GET,POST,PATCH,DELETE | C,R,U,D | auth (R); admin/superadmin (W) |
| 8 | `tb_payment_methods` | `/api/v1/catalog/tb_payment_methods` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/buyer (R); admin/buyer (W) |
| 9 | `tbd_user_payment_methods` | `/api/v1/payment-methods`, `/api/v1/catalog/tbd_user_payment_methods` | GET,POST,PATCH,DELETE | C,R,U,D | owner/admin/support (R); owner/admin (C/U/D) |
| 10 | `tb_user_addresses` | `/api/v1/catalog/tb_user_addresses` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/buyer (R); admin/buyer (W, ownership) |
| 11 | `tbd_address_components` | `/api/v1/catalog/tbd_address_components` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/buyer (R); admin/buyer (W) |
| 12 | `tb_carts` | `/api/v1/carts`, `/api/v1/catalog/tb_carts` | GET,POST,PATCH,DELETE | C,R,U,D | owner/admin/support (R); buyer/common/admin (C/U/D, ownership) |
| 13 | `tbd_carts_items` | `/api/v1/carts/:id/items`, `/api/v1/catalog/tbd_carts_items` | GET,POST,PATCH,DELETE | C,R,U,D | owner/admin/support (R); owner/admin (C/U/D) |
| 14 | `tb_buyer_orders` | `/api/v1/orders`, `/api/v1/catalog/tb_buyer_orders` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/seller/buyer (R con ownership); buyer/seller/admin (C); seller/admin/support (status) |
| 15 | `tbd_order_items` | `/api/v1/orders/:id` (detalle), `/api/v1/catalog/tbd_order_items` | GET,POST,PATCH,DELETE | C,R,U,D | auth por ownership; admin (W via catalog) |
| 16 | `tb_payments` | `/api/v1/payments`, `/api/v1/catalog/tb_payments` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/seller/buyer (R); admin/buyer (C); admin (U/D) |
| 17 | `tb_payment_transaction` | `/api/v1/catalog/tb_payment_transaction` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support (R); admin (W) |
| 18 | `tb_shipments` | `/api/v1/shipments`, `/api/v1/catalog/tb_shipments` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/seller (R/W); admin (D) |
| 19 | `tb_order_cancellations` | `/api/v1/cancellations`, `/api/v1/catalog/tb_order_cancellations` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/buyer/seller (R); buyer/support/admin (C); support/admin (U/D) |
| 20 | `tbd_cancellation_items` | `/api/v1/catalog/tbd_cancellation_items` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support (R/W) |
| 21 | `tb_returns` | `/api/v1/catalog/tb_returns` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support/buyer/seller (R); admin/support (W) |
| 22 | `tbd_return_items` | `/api/v1/catalog/tbd_return_items` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support (R/W) |
| 23 | `tb_refunds` | `/api/v1/catalog/tb_refunds` | GET,POST,PATCH,DELETE | C,R,U,D | admin/support (R/W) |
| 24 | `tbd_users_wishlist_products` | `/api/v1/catalog/tbd_users_wishlist_products` | GET,POST,PATCH,DELETE | C,R,U,D | admin/buyer/support (R); buyer/admin (W) |
| 25 | `tb_logs` | `/api/v1/catalog/tb_logs` (solo lectura), `/api/v1/logs/sql` | GET | R | superadmin/admin/support (R); **POST/PATCH/DELETE bloqueados** |

## 2) Vistas SQL (PostgreSQL)
| Vista SQL | Descripción | Operación |
|---|---|---|
| `vw_trazabilidad_productos` | Vista migrada MySQL→PG15 (trazabilidad productos + roles DB) | SELECT |
| `vw_trazabilidad_usuarios` | Vista migrada MySQL→PG15 (trazabilidad usuarios + roles DB) | SELECT |
| `vw_users` | Vista segura de usuarios (sin `password`) | SELECT |
| `vw_<tabla>` (25 vistas) | Vista de lectura segura por tabla; en `vw_tb_users` se oculta `password` | SELECT |
| `vw_catalog_products` | Catálogo enriquecido (producto + categoría + proveedor) | SELECT |
| `vw_orders_detail` | Pedido + items + vendedor (lectura enriquecida) | SELECT |
| `vw_payments_detail` | Pago + transacción + método de pago (lectura enriquecida) | SELECT |

## 3) Vistas MongoDB (5)
| Vista Mongo | Descripción | Operación |
|---|---|---|
| `vw_public_reviews` | Reseñas públicas aprobadas/activas | READ |
| `vw_active_shipments` | Envíos activos (no entregado/cancelado/devuelto) | READ |
| `vw_user_addresses_active` | Direcciones activas | READ |
| `vw_products_rating_summary` | Resumen de rating por producto | READ |
| `vw_audit_logs_recent` | Últimos logs de auditoría | READ |

## 4) Colecciones NoSQL (3 + col_logs)
| Colección | Endpoint(s) REST | Métodos HTTP | CRUD | Roles / Notas |
|---|---|---|---|---|---|
| `col_users_adress` | `/api/v1/users/:uid/addresses` | GET,POST,PATCH,DELETE | C,R,U,D | Valida `uid` en `tb_users`; ownership (self/admin/support) |
| `col_products_reviews` | `/api/v1/products/:pid/reviews` | GET,POST,PATCH,DELETE | C,R,U,D | Valida `pid` en `tb_products` y `uid` en `tb_users`; ownership |
| `col_shipment_tracking` | `/api/v1/orders/:oid/tracking` | GET,POST,PATCH,DELETE | C,R,U,D | Valida `oid` en `tb_buyer_orders`; DELETE solo admin/superadmin |
| `col_logs` | `/api/v1/logs/nosql`, `/api/v1/logs`, `/api/v1/logs/requests/:requestId` | GET | R | Escritura solo por middleware/auditoría; sin CRUD público |

## 5) Endpoints híbridos SQL + NoSQL
| Endpoint | Composición | Notas |
|---|---|---|
| `GET /api/v1/users/:id/profile` | `tb_users` + `tb_people` (SQL) + `col_users_adress` (Mongo) | Perfil unificado |
| `GET /api/v1/products/:id/detail` | `tb_products` + categorías/proveedores (SQL) + `col_products_reviews` + avg/count (Mongo) | Detalle enriquecido |
| `GET /api/v1/orders/:id/detail` | `tb_buyer_orders` + `tbd_order_items` + `tb_payments` (SQL) + `col_shipment_tracking` (Mongo) | Detalle completo |
| `POST /api/v1/orders` | INSERT orden+items SQL + init tracking Mongo | Mismo `request_id`; si Mongo falla => `202 pending_tracking` |

## 6) Códigos HTTP usados
`200, 201, 202, 204, 400, 401, 403, 404, 409, 422, 500, 503`
