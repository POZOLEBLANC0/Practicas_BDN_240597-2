# Diccionario de Datos â€” db_test_7b

**Motor:** MySQL 8.0+ / InnoDB Â· **Juego de caracteres:** utf8mb4 Â· **Fuente:** `db_test_7b2111.sql`

## Ãndice general

1. [Resumen ejecutivo e inventario](#resumen-ejecutivo-e-inventario)
2. [ClasificaciÃ³n por mÃ³dulos](#clasificaciÃ³n-por-mÃ³dulos-funcionales)
3. [Fichas de tablas](#fichas-tÃ©cnicas-de-tablas)
4. [Vistas y automatizaciÃ³n](#catÃ¡logo-de-automatizaciÃ³n-y-vistas)

## Resumen ejecutivo e inventario

El esquema modela comercio electrÃ³nico: identidad, catÃ¡logo, Ã³rdenes, pagos, logÃ­stica y trazabilidad. El siguiente inventario se obtuvo del DDL; los textos funcionales no definidos mediante comentarios en el SQL se identifican como interpretaciÃ³n basada en nombres y restricciones.

| Objeto | Cantidad |
|---|---:|
| Tablas | 25 |
| Llaves forÃ¡neas | 34 |
| Vistas | 30 |
| Triggers | 72 |
| Funciones | 6 |
| Procedimientos | 5 |
| Eventos | 2 |

**Integridad de extracciÃ³n:** 25 tablas fÃ­sicas y 34 clÃ¡usulas `FOREIGN KEY` extraÃ­das.

## Resumen VolumÃ©trico y Estado de PoblaciÃ³n de Datos

Conteos calculados a partir de las tuplas de cada sentencia `INSERT INTO` del respaldo. Las tablas sin sentencias de inserciÃ³n se reportan con cero filas.

| # | Nombre de la Tabla | MÃ³dulo | Registros Poblados | Porcentaje del Total | Observaciones / Regla de Negocio Aplicada |
|---:|---|---|---:|---:|---|
| 1 | `tb_users` | 1. Usuarios y Seguridad | 7,512 | 8.40% | Cuentas cargadas como entidades de identidad; el estado activo/inactivo se conserva por fila. |
| 2 | `tb_people` | 1. Usuarios y Seguridad | 7,503 | 8.39% | Datos personales asociados a cuentas; la carga mantiene la relaciÃ³n definida por sus claves. |
| 3 | `tb_user_addresses` | 1. Usuarios y Seguridad | 7 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 4 | `tbd_address_components` | 1. Usuarios y Seguridad | 36 | 0.04% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 5 | `tbd_user_payment_methods` | 1. Usuarios y Seguridad | 5 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 6 | `tbd_users_wishlist_products` | 1. Usuarios y Seguridad | 0 | 0.00% | Tabla estructural lista para operaciÃ³n; el respaldo no contiene sentencias INSERT para esta tabla. |
| 7 | `tb_products` | 2. CatÃ¡logo y Productos | 7,007 | 7.84% | CatÃ¡logo de productos poblado con sus atributos comerciales. |
| 8 | `tbc_categories` | 2. CatÃ¡logo y Productos | 100 | 0.11% | CatÃ¡logo de 100 categorÃ­as, con jerarquÃ­a/autorreferencia definida por el DDL. |
| 9 | `tbd_products_categorias` | 2. CatÃ¡logo y Productos | 15,348 | 17.16% | Relaciones producto-categorÃ­a cargadas para clasificar el catÃ¡logo. |
| 10 | `tbd_products_users_providers` | 2. CatÃ¡logo y Productos | 7,007 | 7.84% | Ofertas producto-proveedor cargadas para asociar inventario y proveedor. |
| 11 | `tbc_payment_methods_types` | 2. CatÃ¡logo y Productos | 5 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 12 | `tb_buyer_orders` | 3. Ã“rdenes y Pagos | 6 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 13 | `tb_carts` | 3. Ã“rdenes y Pagos | 5 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 14 | `tb_payment_methods` | 3. Ã“rdenes y Pagos | 5 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 15 | `tb_payment_transaction` | 3. Ã“rdenes y Pagos | 8 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 16 | `tb_payments` | 3. Ã“rdenes y Pagos | 10 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 17 | `tbd_carts_items` | 3. Ã“rdenes y Pagos | 22 | 0.02% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 18 | `tbd_order_items` | 3. Ã“rdenes y Pagos | 21 | 0.02% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 19 | `tb_shipments` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 5 | 0.01% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 20 | `tb_returns` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 1 | 0.00% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 21 | `tb_refunds` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 1 | 0.00% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 22 | `tb_order_cancellations` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 2 | 0.00% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 23 | `tbd_return_items` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 1 | 0.00% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 24 | `tbd_cancellation_items` | 4. EnvÃ­os, Devoluciones y Cancelaciones | 1 | 0.00% | Registros cargados segÃºn las tuplas INSERT del respaldo. |
| 25 | `tb_logs` | 5. AuditorÃ­a y BitÃ¡cora | 44,802 | 50.10% | BitÃ¡cora con 44,802 eventos; conserva operaciones de auditorÃ­a registradas en el respaldo. |
|  | **Total General de Registros** | **25 tablas** | **89,420** | **100.00%** | Conteo exacto de tuplas INSERT. |

## ClasificaciÃ³n por mÃ³dulos funcionales

### Usuarios y Seguridad

`tb_users`, `tb_people`, `tb_user_addresses`, `tbd_address_components`, `tbd_user_payment_methods`, `tbd_users_wishlist_products`

### CatÃ¡logo y Productos

`tb_products`, `tbc_categories`, `tbd_products_categorias`, `tbd_products_users_providers`, `tbc_payment_methods_types`

### Ã“rdenes y Pagos

`tb_buyer_orders`, `tb_carts`, `tb_payment_methods`, `tb_payment_transaction`, `tb_payments`, `tbd_carts_items`, `tbd_order_items`

### EnvÃ­os, Devoluciones y Cancelaciones

`tb_shipments`, `tb_returns`, `tb_refunds`, `tb_order_cancellations`, `tbd_return_items`, `tbd_cancellation_items`

### AuditorÃ­a y BitÃ¡cora

`tb_logs`

## Fichas tÃ©cnicas de tablas

### `tb_buyer_orders`

- **Nombre:** `tb_buyer_orders`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 6 registros
- **DescripciÃ³n funcional:** Ã“rdenes de compra, importes y estado de cumplimiento.
- **Triggers asociados:** `trg_tb_buyer_orders_after_insert`, `trg_tb_buyer_orders_after_update`, `trg_tb_buyer_orders_after_delete`.
- **Vistas asociadas:** ninguna.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `seller_ID` | `int` | FK, NN | â€” | tb_buyer_orders_ibfk_1: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador del vendedor. |
| 3 | `subtotal` | `decimal(12,2)` | NN | '0.00' | â€” | Campo subtotal; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `shipping_cost` | `decimal(12,2)` | NN | '0.00' | â€” | Campo shipping_cost; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `fulfillment_status` | `enum('Pending','Accepted','Preparing','Sent','Delivered','Canceled','Returned')` | NN | 'Pending' | â€” | Campo fulfillment_status; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 7 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 8 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `seller_ID` (`seller_ID`)`
- `CONSTRAINT `tb_buyer_orders_ibfk_1` FOREIGN KEY (`seller_ID`) REFERENCES `tb_users` (`ID`)`
- `CONSTRAINT `tb_buyer_orders_chk_1` CHECK ((`subtotal` >= 0))`
- `CONSTRAINT `tb_buyer_orders_chk_2` CHECK ((`shipping_cost` >= 0))`

### `tb_carts`

- **Nombre:** `tb_carts`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 5 registros
- **DescripciÃ³n funcional:** Carritos de compra asociados a usuarios.
- **Triggers asociados:** `trg_tb_carts_after_insert`, `trg_tb_carts_after_update`, `trg_tb_carts_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `user_ID` | `int` | FK, UQ, NN | â€” | tb_carts_ibfk_1: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 3 | `status` | `bit(1)` | â€” | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 4 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 5 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `uk_cart_user` (`user_ID`)`
- `CONSTRAINT `tb_carts_ibfk_1` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`

### `tb_logs`

- **Nombre:** `tb_logs`
- **MÃ³dulo:** AuditorÃ­a y BitÃ¡cora
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 44,802 registros
- **DescripciÃ³n funcional:** BitÃ¡cora de operaciones, usuario, fecha y descripciÃ³n para auditorÃ­a.
- **Triggers asociados:** ninguno.
- **Vistas asociadas:** `vw_trazabilidad_address_components`, `vw_trazabilidad_buyer_orders`, `vw_trazabilidad_cancellation_items`, `vw_trazabilidad_carts`, `vw_trazabilidad_carts_items`, `vw_trazabilidad_categories`, `vw_trazabilidad_order_cancellations`, `vw_trazabilidad_order_items`, `vw_trazabilidad_payment_methods`, `vw_trazabilidad_payment_methods_types`, `vw_trazabilidad_payment_transaction`, `vw_trazabilidad_payments`, `vw_trazabilidad_people`, `vw_trazabilidad_productos`, `vw_trazabilidad_products_categorias`, `vw_trazabilidad_products_users_providers`, `vw_trazabilidad_refunds`, `vw_trazabilidad_return_items`, `vw_trazabilidad_returns`, `vw_trazabilidad_shipments`, `vw_trazabilidad_user_addresses`, `vw_trazabilidad_user_payment_methods`, `vw_trazabilidad_users_wishlist_products`, `vw_trazabilidad_usuarios`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int` | PK, NN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `table_name` | `varchar(80)` | NN | â€” | â€” | Nombre de la tabla afectada. |
| 3 | `table_operation` | `enum('Create','Read','Update','Delete')` | â€” | NULL | â€” | Tipo de operaciÃ³n auditada. |
| 4 | `db_user` | `varchar(80)` | NN | â€” | â€” | Usuario de base de datos que ejecutÃ³ la operaciÃ³n. |
| 5 | `operation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la operaciÃ³n auditada. |
| 6 | `table_description` | `text` | NN | â€” | â€” | Campo table_description; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `operation_status` | `bit(1)` | â€” | b'1' | â€” | Campo operation_status; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`

### `tb_order_cancellations`

- **Nombre:** `tb_order_cancellations`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 2 registros
- **DescripciÃ³n funcional:** Cancelaciones solicitadas para Ã³rdenes.
- **Triggers asociados:** `trg_tb_order_cancellations_after_insert`, `trg_tb_order_cancellations_after_update`, `trg_tb_order_cancellations_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_3`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `order_ID` | `int unsigned` | FK, NN, UN | â€” | fk_order_cancellations_order: tb_buyer_orders.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `reason` | `text` | â€” | â€” | â€” | Campo reason; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 5 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 6 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_order_cancellations_order` (`order_ID`)`
- `CONSTRAINT `fk_order_cancellations_order` FOREIGN KEY (`order_ID`) REFERENCES `tb_buyer_orders` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_payment_methods`

- **Nombre:** `tb_payment_methods`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 5 registros
- **DescripciÃ³n funcional:** MÃ©todos de pago registrados por usuarios.
- **Triggers asociados:** `trg_tb_payment_methods_after_insert`, `trg_tb_payment_methods_after_update`, `trg_tb_payment_methods_after_delete`.
- **Vistas asociadas:** ninguna.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `user_ID` | `int` | FK, NN | â€” | fk_payment_methods_user: tb_users.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Identificador de usuario asociado. |
| 3 | `name` | `varchar(50)` | â€” | NULL | â€” | Nombre visible de la entidad. |
| 4 | `description` | `varchar(255)` | â€” | NULL | â€” | DescripciÃ³n textual de la entidad. |
| 5 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_payment_methods_user` (`user_ID`)`
- `CONSTRAINT `fk_payment_methods_user` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_payment_transaction`

- **Nombre:** `tb_payment_transaction`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 8 registros
- **DescripciÃ³n funcional:** Transacciones enviadas al procesador de pagos.
- **Triggers asociados:** `trg_tb_payment_transaction_after_insert`, `trg_tb_payment_transaction_after_update`, `trg_tb_payment_transaction_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `payment_ID` | `int unsigned` | FK, NN, UN | â€” | fk_payment_transaction_payment: tb_payments.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo payment_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `transaction_ref` | `varchar(255)` | â€” | NULL | â€” | Campo transaction_ref; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `amount` | `decimal(12,2)` | â€” | NULL | â€” | Campo amount; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_payment_transaction_payment` (`payment_ID`)`
- `CONSTRAINT `fk_payment_transaction_payment` FOREIGN KEY (`payment_ID`) REFERENCES `tb_payments` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_payments`

- **Nombre:** `tb_payments`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 10 registros
- **DescripciÃ³n funcional:** Pagos aplicados a Ã³rdenes con un mÃ©todo asociado.
- **Triggers asociados:** `trg_tb_payments_after_insert`, `trg_tb_payments_after_update`, `trg_tb_payments_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `order_ID` | `int unsigned` | FK, NN, UN | â€” | fk_payments_order: tb_buyer_orders.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `user_payment_method_ID` | `bigint unsigned` | FK, UN | NULL | fk_payments_user_payment_method: tbd_user_payment_methods.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo user_payment_method_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `amount` | `decimal(12,2)` | â€” | NULL | â€” | Campo amount; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_payments_order` (`order_ID`)`
- `KEY `fk_payments_user_payment_method` (`user_payment_method_ID`)`
- `CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_ID`) REFERENCES `tb_buyer_orders` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`
- `CONSTRAINT `fk_payments_user_payment_method` FOREIGN KEY (`user_payment_method_ID`) REFERENCES `tbd_user_payment_methods` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_people`

- **Nombre:** `tb_people`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 7,503 registros
- **DescripciÃ³n funcional:** Datos personales asociados a una cuenta.
- **Triggers asociados:** `trg_tb_people_after_insert`, `trg_tb_people_after_update`, `trg_tb_people_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `person_ID` | `bigint unsigned` | PK, NN, UN, AI | â€” | â€” | Campo person_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 2 | `user_ID` | `int` | FK, UQ | NULL | fk_people_users: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 3 | `courtesy_title` | `varchar(20)` | â€” | NULL | â€” | Campo courtesy_title; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `given_names` | `varchar(150)` | NN | â€” | â€” | Campo given_names; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `family_names` | `varchar(150)` | NN | â€” | â€” | Campo family_names; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `birth_date` | `date` | â€” | NULL | â€” | Campo birth_date; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `gender` | `enum('Hombre','Mujer','Prefiero no decirlo')` | NN | 'Prefiero no decirlo' | â€” | Campo gender; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `country_code` | `char(2)` | â€” | NULL | â€” | Campo country_code; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `phone` | `varchar(25)` | â€” | NULL | â€” | Campo phone; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 10 | `status` | `bit(1)` | â€” | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 11 | `creation_date` | `datetime` | â€” | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 12 | `last_update` | `datetime` | â€” | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`person_ID`)`
- `UNIQUE KEY `user_ID` (`user_ID`)`
- `CONSTRAINT `fk_people_users` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`

### `tb_products`

- **Nombre:** `tb_products`
- **MÃ³dulo:** CatÃ¡logo y Productos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 7,007 registros
- **DescripciÃ³n funcional:** CatÃ¡logo de productos, precios, existencias y estado.
- **Triggers asociados:** `trg_tb_products_after_insert`, `trg_tb_products_after_update`, `trg_tb_products_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`, `vw_total_products_by_category`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `SKU` | `varchar(50)` | UQ, NN | â€” | â€” | Campo SKU; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `name` | `varchar(250)` | NN | â€” | â€” | Nombre visible de la entidad. |
| 4 | `description` | `text` | â€” | â€” | â€” | DescripciÃ³n textual de la entidad. |
| 5 | `current_price` | `decimal(10,2)` | NN | '0.00' | â€” | Precio vigente. |
| 6 | `current_stock` | `int unsigned` | NN, UN | '0' | â€” | Existencia disponible. |
| 7 | `status` | `bit(1)` | â€” | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 8 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 9 | `last_update` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `SKU` (`SKU`)`

### `tb_refunds`

- **Nombre:** `tb_refunds`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 1 registros
- **DescripciÃ³n funcional:** Reembolsos vinculados con Ã³rdenes.
- **Triggers asociados:** `trg_tb_refunds_after_insert`, `trg_tb_refunds_after_update`, `trg_tb_refunds_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_3`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `order_ID` | `int unsigned` | FK, NN, UN | â€” | fk_refunds_order: tb_buyer_orders.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `reason` | `text` | â€” | â€” | â€” | Campo reason; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `amount` | `decimal(12,2)` | â€” | NULL | â€” | Campo amount; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_refunds_order` (`order_ID`)`
- `CONSTRAINT `fk_refunds_order` FOREIGN KEY (`order_ID`) REFERENCES `tb_buyer_orders` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_returns`

- **Nombre:** `tb_returns`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 1 registros
- **DescripciÃ³n funcional:** Solicitudes de devoluciÃ³n asociadas a Ã³rdenes.
- **Triggers asociados:** `trg_tb_returns_after_insert`, `trg_tb_returns_after_update`, `trg_tb_returns_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_2`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `order_ID` | `int unsigned` | FK, NN, UN | â€” | fk_returns_order: tb_buyer_orders.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `reason` | `text` | â€” | â€” | â€” | Campo reason; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 5 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 6 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_returns_order` (`order_ID`)`
- `CONSTRAINT `fk_returns_order` FOREIGN KEY (`order_ID`) REFERENCES `tb_buyer_orders` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_shipments`

- **Nombre:** `tb_shipments`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 5 registros
- **DescripciÃ³n funcional:** EnvÃ­os de Ã³rdenes y direcciÃ³n de entrega.
- **Triggers asociados:** `trg_tb_shipments_after_insert`, `trg_tb_shipments_after_update`, `trg_tb_shipments_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `order_ID` | `int unsigned` | FK, NN, UN | â€” | fk_shipments_order: tb_buyer_orders.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `address_ID` | `bigint unsigned` | FK, UN | NULL | fk_shipments_address: tb_user_addresses.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Campo address_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `carrier` | `varchar(50)` | â€” | NULL | â€” | Campo carrier; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `tracking_number` | `varchar(100)` | â€” | NULL | â€” | Campo tracking_number; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `status` | `bit(1)` | â€” | NULL | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 7 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 8 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 10 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `fk_shipments_order` (`order_ID`)`
- `KEY `fk_shipments_address` (`address_ID`)`
- `CONSTRAINT `fk_shipments_address` FOREIGN KEY (`address_ID`) REFERENCES `tb_user_addresses` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`
- `CONSTRAINT `fk_shipments_order` FOREIGN KEY (`order_ID`) REFERENCES `tb_buyer_orders` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tb_user_addresses`

- **Nombre:** `tb_user_addresses`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 7 registros
- **DescripciÃ³n funcional:** Direcciones de entrega vinculadas a usuarios.
- **Triggers asociados:** `trg_tb_user_addresses_after_insert`, `trg_tb_user_addresses_after_update`, `trg_tb_user_addresses_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_3`, `vw_practica04_caso_4`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `bigint unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `user_ID` | `int` | FK, NN | â€” | fk_addresses_users: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 3 | `address_label` | `varchar(100)` | NN | â€” | â€” | Campo address_label; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `recipient_name` | `varchar(150)` | â€” | NULL | â€” | Campo recipient_name; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `recipient_phone` | `varchar(25)` | â€” | NULL | â€” | Campo recipient_phone; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `delivery_instructions` | `varchar(500)` | â€” | NULL | â€” | Campo delivery_instructions; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `latitude` | `decimal(10,7)` | â€” | NULL | â€” | Campo latitude; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `longitude` | `decimal(10,7)` | â€” | NULL | â€” | Campo longitude; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `is_default` | `tinyint(1)` | NN | '0' | â€” | Campo is_default; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 10 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 11 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 12 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `idx_user_addresses` (`user_ID`)`
- `CONSTRAINT `fk_addresses_users` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`
- `CONSTRAINT `chk_coordinates` CHECK ((((`latitude` is null) and (`longitude` is null)) or ((`latitude` is not null) and (`longitude` is not null))))`
- `CONSTRAINT `chk_latitude` CHECK ((`latitude` between -(90) and 90))`
- `CONSTRAINT `chk_longitude` CHECK ((`longitude` between -(180) and 180))`

### `tb_users`

- **Nombre:** `tb_users`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 7,512 registros
- **DescripciÃ³n funcional:** Cuentas, credenciales y estado de usuario.
- **Triggers asociados:** `trg_tb_users_after_insert`, `trg_tb_users_after_update`, `trg_tb_users_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int` | PK, NN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `email` | `varchar(100)` | UQ, NN | â€” | â€” | Correo de acceso/contacto. |
| 3 | `nick` | `varchar(50)` | UQ, NN | â€” | â€” | Nombre de usuario pÃºblico o de acceso. |
| 4 | `password` | `varchar(255)` | NN | â€” | â€” | Credencial almacenada. |
| 5 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 6 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |
| 7 | `last_login` | `datetime` | â€” | NULL | â€” | Campo last_login; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `status` | `bit(1)` | â€” | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `email` (`email`)`
- `UNIQUE KEY `nick` (`nick`)`

### `tbc_categories`

- **Nombre:** `tbc_categories`
- **MÃ³dulo:** CatÃ¡logo y Productos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 100 registros
- **DescripciÃ³n funcional:** CatÃ¡logo jerÃ¡rquico de categorÃ­as con autorreferencia.
- **Triggers asociados:** `trg_tbc_categories_after_insert`, `trg_tbc_categories_after_update`, `trg_tbc_categories_after_delete`.
- **Vistas asociadas:** `vw_total_products_by_category`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `name` | `varchar(120)` | UQ, NN | â€” | â€” | Nombre visible de la entidad. |
| 3 | `description` | `text` | â€” | â€” | â€” | DescripciÃ³n textual de la entidad. |
| 4 | `sup_id_category` | `int unsigned` | FK, UN | NULL | fk_superior_category: tbc_categories.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo sup_id_category; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `last_update` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `name` (`name`)`
- `KEY `fk_superior_category` (`sup_id_category`)`
- `CONSTRAINT `fk_superior_category` FOREIGN KEY (`sup_id_category`) REFERENCES `tbc_categories` (`ID`)`

### `tbc_payment_methods_types`

- **Nombre:** `tbc_payment_methods_types`
- **MÃ³dulo:** CatÃ¡logo y Productos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 5 registros
- **DescripciÃ³n funcional:** CatÃ¡logo de tipos de mÃ©todo de pago.
- **Triggers asociados:** `trg_tbc_payment_methods_types_after_insert`, `trg_tbc_payment_methods_types_after_update`, `trg_tbc_payment_methods_types_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `code` | `varchar(30)` | NN | â€” | â€” | Campo code; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `description` | `text` | NN | â€” | â€” | DescripciÃ³n textual de la entidad. |
| 4 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 5 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 6 | `last_update` | `datetime` | â€” | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`

### `tbd_address_components`

- **Nombre:** `tbd_address_components`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 36 registros
- **DescripciÃ³n funcional:** Componentes jerÃ¡rquicos de direcciones y relaciÃ³n padre-hijo.
- **Triggers asociados:** `trg_tbd_address_components_after_insert`, `trg_tbd_address_components_after_update`, `trg_tbd_address_components_after_delete`.
- **Vistas asociadas:** ninguna.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `bigint unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `address_ID` | `bigint unsigned` | FK, UQ, NN, UN | â€” | fk_component_address: tb_user_addresses.ID (ON DELETE RESTRICT); fk_component_parent: tbd_address_components.address_ID (ON DELETE RESTRICT) | Campo address_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `value` | `varchar(255)` | NN | â€” | â€” | Campo value; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `component_type` | `varchar(50)` | NN | â€” | â€” | Campo component_type; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 6 | `address_sup_ID` | `bigint unsigned` | FK, UN | NULL | fk_component_parent: tbd_address_components.ID (ON DELETE RESTRICT) | Campo address_sup_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 8 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `uk_address_component` (`address_ID`,`ID`)`
- `KEY `idx_address_parent` (`address_ID`,`address_sup_ID`)`
- `CONSTRAINT `fk_component_address` FOREIGN KEY (`address_ID`) REFERENCES `tb_user_addresses` (`ID`) ON DELETE RESTRICT`
- `CONSTRAINT `fk_component_parent` FOREIGN KEY (`address_ID`, `address_sup_ID`) REFERENCES `tbd_address_components` (`address_ID`, `ID`) ON DELETE RESTRICT`

### `tbd_cancellation_items`

- **Nombre:** `tbd_cancellation_items`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 1 registros
- **DescripciÃ³n funcional:** Productos incluidos en cancelaciones.
- **Triggers asociados:** `trg_tbd_cancellation_items_after_insert`, `trg_tbd_cancellation_items_after_update`, `trg_tbd_cancellation_items_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_3`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `cancellation_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_cancellation_items_cancellation: tb_order_cancellations.ID (ON DELETE CASCADE; ON UPDATE CASCADE) | Campo cancellation_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 2 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_cancellation_items_product: tb_products.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Identificador de producto asociado. |
| 3 | `quantity` | `int unsigned` | UN | NULL | â€” | Campo quantity; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 5 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`cancellation_ID`,`product_ID`)`
- `KEY `fk_cancellation_items_product` (`product_ID`)`
- `CONSTRAINT `fk_cancellation_items_cancellation` FOREIGN KEY (`cancellation_ID`) REFERENCES `tb_order_cancellations` (`ID`) ON DELETE CASCADE ON UPDATE CASCADE`
- `CONSTRAINT `fk_cancellation_items_product` FOREIGN KEY (`product_ID`) REFERENCES `tb_products` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`

### `tbd_carts_items`

- **Nombre:** `tbd_carts_items`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 22 registros
- **DescripciÃ³n funcional:** Renglones de producto/proveedor dentro de carritos.
- **Triggers asociados:** `trg_tbd_carts_items_after_insert`, `trg_tbd_carts_items_after_update`, `trg_tbd_carts_items_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `cart_ID` | `int unsigned` | PK, FK, NN, UN | â€” | tbd_carts_items_ibfk_1: tb_carts.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo cart_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 2 | `provider_ID` | `int` | PK, FK, NN | â€” | tbd_carts_items_ibfk_2: tbd_products_users_providers.user_ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo provider_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | tbd_carts_items_ibfk_3: tbd_products_users_providers.product_ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de producto asociado. |
| 4 | `quantity` | `int unsigned` | NN, UN | '1' | â€” | Campo quantity; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`cart_ID`,`provider_ID`,`product_ID`)`
- `KEY `provider_ID` (`provider_ID`)`
- `KEY `product_ID` (`product_ID`)`
- `CONSTRAINT `tbd_carts_items_ibfk_1` FOREIGN KEY (`cart_ID`) REFERENCES `tb_carts` (`ID`)`
- `CONSTRAINT `tbd_carts_items_ibfk_2` FOREIGN KEY (`provider_ID`) REFERENCES `tbd_products_users_providers` (`user_ID`)`
- `CONSTRAINT `tbd_carts_items_ibfk_3` FOREIGN KEY (`product_ID`) REFERENCES `tbd_products_users_providers` (`product_ID`)`
- `CONSTRAINT `chk_cart_quantity` CHECK ((`quantity` > 0))`

### `tbd_order_items`

- **Nombre:** `tbd_order_items`
- **MÃ³dulo:** Ã“rdenes y Pagos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 21 registros
- **DescripciÃ³n funcional:** Renglones de producto/proveedor dentro de Ã³rdenes.
- **Triggers asociados:** `trg_tbd_order_items_after_insert`, `trg_tbd_order_items_after_update`, `trg_tbd_order_items_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `int unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `seller_order_ID` | `int unsigned` | FK, NN, UN | â€” | tbd_order_items_ibfk_1: tb_buyer_orders.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo seller_order_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 3 | `product_ID` | `int unsigned` | FK, NN, UN | â€” | tbd_order_items_ibfk_2: tbd_products_users_providers.product_ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de producto asociado. |
| 4 | `provider_ID` | `int` | FK, NN | â€” | tbd_order_items_ibfk_3: tbd_products_users_providers.user_ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo provider_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `product_name` | `varchar(255)` | NN | â€” | â€” | Campo product_name; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `quantity` | `int unsigned` | NN, UN | â€” | â€” | Campo quantity; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `unit_price` | `decimal(12,2)` | NN | â€” | â€” | Campo unit_price; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `subtotal` | `decimal(12,2)` | â€” | â€” | â€” | Campo subtotal; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `KEY `seller_order_ID` (`seller_order_ID`)`
- `KEY `product_ID` (`product_ID`)`
- `KEY `provider_ID` (`provider_ID`)`
- `CONSTRAINT `tbd_order_items_ibfk_1` FOREIGN KEY (`seller_order_ID`) REFERENCES `tb_buyer_orders` (`ID`)`
- `CONSTRAINT `tbd_order_items_ibfk_2` FOREIGN KEY (`product_ID`) REFERENCES `tbd_products_users_providers` (`product_ID`)`
- `CONSTRAINT `tbd_order_items_ibfk_3` FOREIGN KEY (`provider_ID`) REFERENCES `tbd_products_users_providers` (`user_ID`)`
- `CONSTRAINT `tbd_order_items_chk_1` CHECK ((`quantity` > 0))`
- `CONSTRAINT `tbd_order_items_chk_2` CHECK ((`unit_price` >= 0))`

### `tbd_products_categorias`

- **Nombre:** `tbd_products_categorias`
- **MÃ³dulo:** CatÃ¡logo y Productos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 15,348 registros
- **DescripciÃ³n funcional:** AsociaciÃ³n de productos con categorÃ­as.
- **Triggers asociados:** `trg_tbd_products_categorias_after_insert`, `trg_tbd_products_categorias_after_update`, `trg_tbd_products_categorias_after_delete`.
- **Vistas asociadas:** `vw_total_products_by_category`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_product1: tb_products.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de producto asociado. |
| 2 | `category_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_category1: tbc_categories.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de categorÃ­a asociada. |
| 3 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 4 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 5 | `last_update` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`product_ID`,`category_ID`)`
- `KEY `fk_category1_idx` (`category_ID`)`
- `KEY `fk_product1_idx` (`product_ID`)`
- `CONSTRAINT `fk_category1` FOREIGN KEY (`category_ID`) REFERENCES `tbc_categories` (`ID`)`
- `CONSTRAINT `fk_product1` FOREIGN KEY (`product_ID`) REFERENCES `tb_products` (`ID`)`

### `tbd_products_users_providers`

- **Nombre:** `tbd_products_users_providers`
- **MÃ³dulo:** CatÃ¡logo y Productos
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 7,007 registros
- **DescripciÃ³n funcional:** Ofertas de productos por proveedores/vendedores.
- **Triggers asociados:** `trg_tbd_products_users_providers_after_insert`, `trg_tbd_products_users_providers_after_update`, `trg_tbd_products_users_providers_after_delete`.
- **Vistas asociadas:** ninguna.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `user_ID` | `int` | PK, FK, NN | â€” | fk_user1: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 2 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_products2: tb_products.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de producto asociado. |
| 3 | `type_ownership` | `enum('Owner','Reseller','Distributor')` | â€” | NULL | â€” | Campo type_ownership; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 5 | `avalaible_date` | `datetime` | NN | â€” | â€” | Campo avalaible_date; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 7 | `last_update` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`user_ID`,`product_ID`)`
- `KEY `fk_products2` (`product_ID`)`
- `CONSTRAINT `fk_products2` FOREIGN KEY (`product_ID`) REFERENCES `tb_products` (`ID`)`
- `CONSTRAINT `fk_user1` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`

### `tbd_return_items`

- **Nombre:** `tbd_return_items`
- **MÃ³dulo:** EnvÃ­os, Devoluciones y Cancelaciones
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 1 registros
- **DescripciÃ³n funcional:** Productos incluidos en solicitudes de devoluciÃ³n.
- **Triggers asociados:** `trg_tbd_return_items_after_insert`, `trg_tbd_return_items_after_update`, `trg_tbd_return_items_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_2`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `return_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_return_items_return: tb_returns.ID (ON DELETE CASCADE; ON UPDATE CASCADE) | Campo return_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 2 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_return_items_product: tb_products.ID (ON DELETE RESTRICT; ON UPDATE CASCADE) | Identificador de producto asociado. |
| 3 | `quantity` | `int unsigned` | UN | NULL | â€” | Campo quantity; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `creation_date` | `datetime` | â€” | NULL | â€” | Fecha y hora de creaciÃ³n del registro. |
| 5 | `created_at` | `timestamp` | â€” | CURRENT_TIMESTAMP | â€” | Campo created_at; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `created_by` | `varchar(100)` | â€” | NULL | â€” | Campo created_by; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `last_update` | `timestamp` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`return_ID`,`product_ID`)`
- `KEY `fk_return_items_product` (`product_ID`)`
- `CONSTRAINT `fk_return_items_product` FOREIGN KEY (`product_ID`) REFERENCES `tb_products` (`ID`) ON DELETE RESTRICT ON UPDATE CASCADE`
- `CONSTRAINT `fk_return_items_return` FOREIGN KEY (`return_ID`) REFERENCES `tb_returns` (`ID`) ON DELETE CASCADE ON UPDATE CASCADE`

### `tbd_user_payment_methods`

- **Nombre:** `tbd_user_payment_methods`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 5 registros
- **DescripciÃ³n funcional:** MÃ©todos de pago asociados a usuarios.
- **Triggers asociados:** `trg_tbd_user_payment_methods_after_insert`, `trg_tbd_user_payment_methods_after_update`, `trg_tbd_user_payment_methods_after_delete`.
- **Vistas asociadas:** `vw_practica04_caso_1`, `vw_practica04_caso_2`, `vw_practica04_caso_3`, `vw_practica04_caso_4`, `vw_practica04_caso_5`.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `ID` | `bigint unsigned` | PK, NN, UN, AI | â€” | â€” | Identificador primario de la fila. |
| 2 | `user_ID` | `int` | FK, NN | â€” | fk_user_payment_user: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 3 | `payment_method_type_ID` | `int unsigned` | FK, NN, UN | â€” | fk_user_payment_type: tbc_payment_methods_types.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Campo payment_method_type_ID; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 4 | `provider` | `varchar(60)` | UQ, NN | â€” | â€” | Campo provider; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 5 | `provider_method_ref` | `varchar(255)` | UQ, NN | â€” | â€” | Campo provider_method_ref; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 6 | `label` | `varchar(100)` | â€” | NULL | â€” | Campo label; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 7 | `last_four` | `char(4)` | â€” | NULL | â€” | Campo last_four; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 8 | `is_default` | `tinyint(1)` | NN | '0' | â€” | Campo is_default; interpretaciÃ³n funcional inferida por el nombre. Regla efectiva segÃºn restricciones y procesos de la aplicaciÃ³n. |
| 9 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 10 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 11 | `last_update` | `datetime` | â€” | NULL | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`ID`)`
- `UNIQUE KEY `uk_provider_method` (`provider`,`provider_method_ref`)`
- `KEY `fk_user_idx` (`user_ID`)`
- `KEY `fk_payment_type_idx` (`payment_method_type_ID`)`
- `CONSTRAINT `fk_user_payment_type` FOREIGN KEY (`payment_method_type_ID`) REFERENCES `tbc_payment_methods_types` (`ID`)`
- `CONSTRAINT `fk_user_payment_user` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`

### `tbd_users_wishlist_products`

- **Nombre:** `tbd_users_wishlist_products`
- **MÃ³dulo:** Usuarios y Seguridad
- **Motor:** InnoDB
- **Cotejamiento:** utf8mb4 (`utf8mb4_0900_ai_ci`, segÃºn DDL).
- **Registros Actuales:** 0 registros (Tabla estructural lista para operaciÃ³n)
- **DescripciÃ³n funcional:** Productos guardados por usuarios en listas de deseos.
- **Triggers asociados:** `trg_tbd_users_wishlist_products_after_insert`, `trg_tbd_users_wishlist_products_after_update`, `trg_tbd_users_wishlist_products_after_delete`.
- **Vistas asociadas:** ninguna.

| # | Nombre de Columna | Tipo de Dato y Longitud | Restricciones (PK, FK, UQ, NN, UN, AI) | Valor por Defecto | Referencia FK (Tabla.Columna y reglas ON DELETE / ON UPDATE) | DescripciÃ³n Funcional |
|---:|---|---|---|---|---|---|
| 1 | `user_ID` | `int` | PK, FK, NN | â€” | fk_user2: tb_users.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de usuario asociado. |
| 2 | `product_ID` | `int unsigned` | PK, FK, NN, UN | â€” | fk_products3: tb_products.ID (regla no declarada (MySQL: RESTRICT/NO ACTION)) | Identificador de producto asociado. |
| 3 | `status` | `bit(1)` | NN | b'1' | â€” | Indicador de estado/activo segÃºn la lÃ³gica de la entidad. |
| 4 | `creation_date` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de creaciÃ³n del registro. |
| 5 | `last_update` | `datetime` | NN | CURRENT_TIMESTAMP | â€” | Fecha y hora de la Ãºltima modificaciÃ³n. |

**Ãndices y restricciones declaradas:**
- `PRIMARY KEY (`user_ID`,`product_ID`)`
- `KEY `fk_products3` (`product_ID`)`
- `CONSTRAINT `fk_products3` FOREIGN KEY (`product_ID`) REFERENCES `tb_products` (`ID`)`
- `CONSTRAINT `fk_user2` FOREIGN KEY (`user_ID`) REFERENCES `tb_users` (`ID`)`

## CatÃ¡logo de automatizaciÃ³n y vistas

### Vistas

| Vista | Tablas base detectadas | PropÃ³sito (segÃºn SQL) |
|---|---|---|
| `vw_practica04_caso_1` | `tb_users`, `tbd_user_payment_methods`, `tb_user_addresses`, `tb_people`, `tb_carts`, `tbd_carts_items`, `tb_products`, `tbd_order_items`, `tb_payments`, `tbc_payment_methods_types`, `tb_shipments` | Vista de consulta derivada del DDL. |
| `vw_practica04_caso_2` | `tb_users`, `tbd_user_payment_methods`, `tb_carts`, `tbd_carts_items`, `tb_products`, `tbd_order_items`, `tb_payments`, `tb_payment_transaction`, `tb_shipments`, `tb_returns`, `tbd_return_items` | Vista de consulta derivada del DDL. |
| `vw_practica04_caso_3` | `tb_users`, `tbd_user_payment_methods`, `tb_carts`, `tbd_carts_items`, `tb_products`, `tbd_order_items`, `tb_payments`, `tb_payment_transaction`, `tb_order_cancellations`, `tbd_cancellation_items`, `tb_refunds`, `tb_shipments`, `tb_user_addresses` | Vista de consulta derivada del DDL. |
| `vw_practica04_caso_4` | `tb_users`, `tbd_user_payment_methods`, `tb_carts`, `tbd_carts_items`, `tb_products`, `tbd_order_items`, `tb_payments`, `tbc_payment_methods_types`, `tb_shipments`, `tb_user_addresses` | Vista de consulta derivada del DDL. |
| `vw_practica04_caso_5` | `tb_users`, `tbd_user_payment_methods`, `tb_carts`, `tbd_carts_items`, `tb_products`, `tbd_order_items`, `tb_order_cancellations`, `tb_payments`, `tbc_payment_methods_types`, `tb_payment_transaction` | Vista de consulta derivada del DDL. |
| `vw_total_products_by_category` | `tbc_categories`, `tbd_products_categorias`, `tb_products` | Ãrbol recursivo y agregados de productos por categorÃ­a. |
| `vw_trazabilidad_address_components` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_buyer_orders` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_cancellation_items` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_carts` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_carts_items` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_categories` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_order_cancellations` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_order_items` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_payment_methods` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_payment_methods_types` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_payment_transaction` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_payments` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_people` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_productos` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_products_categorias` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_products_users_providers` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_refunds` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_return_items` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_returns` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_shipments` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_user_addresses` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_user_payment_methods` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_users_wishlist_products` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |
| `vw_trazabilidad_usuarios` | `tb_logs` | Consulta de trazabilidad de operaciones desde `tb_logs`. |

### Procedimientos almacenados

| Procedimiento | PropÃ³sito / tablas segÃºn cÃ³digo |
|---|---|
| `sp_register_new_user` | Ver cuerpo |
| `sp_registrar_producto_categoria` | Ver cuerpo |
| `sp_restore_product` | Ver cuerpo |
| `sp_simular_usuarios_masivo` | Ver cuerpo |
| `sp_soft_delete_product` | Ver cuerpo |

### Funciones

| FunciÃ³n | CaracterÃ­sticas declaradas |
|---|---|
| `fn_calcular_edad` | NO SQL     DETERMINISTIC |
| `fn_elemento_aleatorio` | NO SQL |
| `fn_entero_aleatorio` | NO SQL |
| `fn_estatus_probabilistico` | NO SQL |
| `fn_generar_fecha_nacimiento` | NO SQL |
| `fn_verificar_stock` | READS SQL DATA |

### Eventos programados

| Evento | Agenda y operaciÃ³n |
|---|---|
| `evt_depurar_logs_antiguos` | ON SCHEDULE EVERY 1 DAY STARTS '2026-11-11 23:07:50' ON COMPLETION NOT PRESERVE ENABLE DO BEGIN |
| `evt_desactivar_productos_sin_stock` | ON SCHEDULE EVERY 1 HOUR STARTS '2026-11-11 23:06:50' ON COMPLETION NOT PRESERVE ENABLE DO BEGIN |

### Triggers de auditorÃ­a

El esquema contiene **72 triggers**. Son AFTER INSERT, AFTER UPDATE o AFTER DELETE y escriben eventos en `tb_logs` con tabla, operaciÃ³n, usuario y fecha. Se distribuyen en las tablas operativas que tienen las tres operaciones; el inventario completo:

| Trigger | Evento/tabla | Destino |
|---|---|---|
| `trg_tb_buyer_orders_after_insert` | AFTER INSERT ON `tb_buyer_orders` | `tb_logs` |
| `trg_tb_buyer_orders_after_update` | AFTER UPDATE ON `tb_buyer_orders` | `tb_logs` |
| `trg_tb_buyer_orders_after_delete` | AFTER DELETE ON `tb_buyer_orders` | `tb_logs` |
| `trg_tb_carts_after_insert` | AFTER INSERT ON `tb_carts` | `tb_logs` |
| `trg_tb_carts_after_update` | AFTER UPDATE ON `tb_carts` | `tb_logs` |
| `trg_tb_carts_after_delete` | AFTER DELETE ON `tb_carts` | `tb_logs` |
| `trg_tb_order_cancellations_after_insert` | AFTER INSERT ON `tb_order_cancellations` | `tb_logs` |
| `trg_tb_order_cancellations_after_update` | AFTER UPDATE ON `tb_order_cancellations` | `tb_logs` |
| `trg_tb_order_cancellations_after_delete` | AFTER DELETE ON `tb_order_cancellations` | `tb_logs` |
| `trg_tb_payment_methods_after_insert` | AFTER INSERT ON `tb_payment_methods` | `tb_logs` |
| `trg_tb_payment_methods_after_update` | AFTER UPDATE ON `tb_payment_methods` | `tb_logs` |
| `trg_tb_payment_methods_after_delete` | AFTER DELETE ON `tb_payment_methods` | `tb_logs` |
| `trg_tb_payment_transaction_after_insert` | AFTER INSERT ON `tb_payment_transaction` | `tb_logs` |
| `trg_tb_payment_transaction_after_update` | AFTER UPDATE ON `tb_payment_transaction` | `tb_logs` |
| `trg_tb_payment_transaction_after_delete` | AFTER DELETE ON `tb_payment_transaction` | `tb_logs` |
| `trg_tb_payments_after_insert` | AFTER INSERT ON `tb_payments` | `tb_logs` |
| `trg_tb_payments_after_update` | AFTER UPDATE ON `tb_payments` | `tb_logs` |
| `trg_tb_payments_after_delete` | AFTER DELETE ON `tb_payments` | `tb_logs` |
| `trg_tb_people_after_insert` | AFTER INSERT ON `tb_people` | `tb_logs` |
| `trg_tb_people_after_update` | AFTER UPDATE ON `tb_people` | `tb_logs` |
| `trg_tb_people_after_delete` | AFTER DELETE ON `tb_people` | `tb_logs` |
| `trg_tb_products_after_insert` | AFTER INSERT ON `tb_products` | `tb_logs` |
| `trg_tb_products_after_update` | AFTER UPDATE ON `tb_products` | `tb_logs` |
| `trg_tb_products_after_delete` | AFTER DELETE ON `tb_products` | `tb_logs` |
| `trg_tb_refunds_after_insert` | AFTER INSERT ON `tb_refunds` | `tb_logs` |
| `trg_tb_refunds_after_update` | AFTER UPDATE ON `tb_refunds` | `tb_logs` |
| `trg_tb_refunds_after_delete` | AFTER DELETE ON `tb_refunds` | `tb_logs` |
| `trg_tb_returns_after_insert` | AFTER INSERT ON `tb_returns` | `tb_logs` |
| `trg_tb_returns_after_update` | AFTER UPDATE ON `tb_returns` | `tb_logs` |
| `trg_tb_returns_after_delete` | AFTER DELETE ON `tb_returns` | `tb_logs` |
| `trg_tb_shipments_after_insert` | AFTER INSERT ON `tb_shipments` | `tb_logs` |
| `trg_tb_shipments_after_update` | AFTER UPDATE ON `tb_shipments` | `tb_logs` |
| `trg_tb_shipments_after_delete` | AFTER DELETE ON `tb_shipments` | `tb_logs` |
| `trg_tb_user_addresses_after_insert` | AFTER INSERT ON `tb_user_addresses` | `tb_logs` |
| `trg_tb_user_addresses_after_update` | AFTER UPDATE ON `tb_user_addresses` | `tb_logs` |
| `trg_tb_user_addresses_after_delete` | AFTER DELETE ON `tb_user_addresses` | `tb_logs` |
| `trg_tb_users_after_insert` | AFTER INSERT ON `tb_users` | `tb_logs` |
| `trg_tb_users_after_update` | AFTER UPDATE ON `tb_users` | `tb_logs` |
| `trg_tb_users_after_delete` | AFTER DELETE ON `tb_users` | `tb_logs` |
| `trg_tbc_categories_after_insert` | AFTER INSERT ON `tbc_categories` | `tb_logs` |
| `trg_tbc_categories_after_update` | AFTER UPDATE ON `tbc_categories` | `tb_logs` |
| `trg_tbc_categories_after_delete` | AFTER DELETE ON `tbc_categories` | `tb_logs` |
| `trg_tbc_payment_methods_types_after_insert` | AFTER INSERT ON `tbc_payment_methods_types` | `tb_logs` |
| `trg_tbc_payment_methods_types_after_update` | AFTER UPDATE ON `tbc_payment_methods_types` | `tb_logs` |
| `trg_tbc_payment_methods_types_after_delete` | AFTER DELETE ON `tbc_payment_methods_types` | `tb_logs` |
| `trg_tbd_address_components_after_insert` | AFTER INSERT ON `tbd_address_components` | `tb_logs` |
| `trg_tbd_address_components_after_update` | AFTER UPDATE ON `tbd_address_components` | `tb_logs` |
| `trg_tbd_address_components_after_delete` | AFTER DELETE ON `tbd_address_components` | `tb_logs` |
| `trg_tbd_cancellation_items_after_insert` | AFTER INSERT ON `tbd_cancellation_items` | `tb_logs` |
| `trg_tbd_cancellation_items_after_update` | AFTER UPDATE ON `tbd_cancellation_items` | `tb_logs` |
| `trg_tbd_cancellation_items_after_delete` | AFTER DELETE ON `tbd_cancellation_items` | `tb_logs` |
| `trg_tbd_carts_items_after_insert` | AFTER INSERT ON `tbd_carts_items` | `tb_logs` |
| `trg_tbd_carts_items_after_update` | AFTER UPDATE ON `tbd_carts_items` | `tb_logs` |
| `trg_tbd_carts_items_after_delete` | AFTER DELETE ON `tbd_carts_items` | `tb_logs` |
| `trg_tbd_order_items_after_insert` | AFTER INSERT ON `tbd_order_items` | `tb_logs` |
| `trg_tbd_order_items_after_update` | AFTER UPDATE ON `tbd_order_items` | `tb_logs` |
| `trg_tbd_order_items_after_delete` | AFTER DELETE ON `tbd_order_items` | `tb_logs` |
| `trg_tbd_products_categorias_after_insert` | AFTER INSERT ON `tbd_products_categorias` | `tb_logs` |
| `trg_tbd_products_categorias_after_update` | AFTER UPDATE ON `tbd_products_categorias` | `tb_logs` |
| `trg_tbd_products_categorias_after_delete` | AFTER DELETE ON `tbd_products_categorias` | `tb_logs` |
| `trg_tbd_products_users_providers_after_insert` | AFTER INSERT ON `tbd_products_users_providers` | `tb_logs` |
| `trg_tbd_products_users_providers_after_update` | AFTER UPDATE ON `tbd_products_users_providers` | `tb_logs` |
| `trg_tbd_products_users_providers_after_delete` | AFTER DELETE ON `tbd_products_users_providers` | `tb_logs` |
| `trg_tbd_return_items_after_insert` | AFTER INSERT ON `tbd_return_items` | `tb_logs` |
| `trg_tbd_return_items_after_update` | AFTER UPDATE ON `tbd_return_items` | `tb_logs` |
| `trg_tbd_return_items_after_delete` | AFTER DELETE ON `tbd_return_items` | `tb_logs` |
| `trg_tbd_user_payment_methods_after_insert` | AFTER INSERT ON `tbd_user_payment_methods` | `tb_logs` |
| `trg_tbd_user_payment_methods_after_update` | AFTER UPDATE ON `tbd_user_payment_methods` | `tb_logs` |
| `trg_tbd_user_payment_methods_after_delete` | AFTER DELETE ON `tbd_user_payment_methods` | `tb_logs` |
| `trg_tbd_users_wishlist_products_after_insert` | AFTER INSERT ON `tbd_users_wishlist_products` | `tb_logs` |
| `trg_tbd_users_wishlist_products_after_update` | AFTER UPDATE ON `tbd_users_wishlist_products` | `tb_logs` |
| `trg_tbd_users_wishlist_products_after_delete` | AFTER DELETE ON `tbd_users_wishlist_products` | `tb_logs` |

---

## Notas de interpretaciÃ³n

- Los tipos, nullabilidad, claves, valores predeterminados, motor y cotejamiento provienen del DDL. La descripciÃ³n funcional por columna es interpretativa cuando el respaldo no contiene comentarios `COMMENT`.
- Las reglas FK `ON DELETE` y `ON UPDATE` solo se consignan si aparecen explÃ­citamente; en ausencia de clÃ¡usula se indica la regla predeterminada de restricciÃ³n de MySQL.
- El archivo SQL registra definiciones y tambiÃ©n datos. El diccionario se construye desde `CREATE TABLE`, `CREATE VIEW` y bloques de rutinas, sin tratar filas de datos como DDL.
