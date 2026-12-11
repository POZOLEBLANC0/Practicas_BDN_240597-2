# Diccionario de Datos NoSQL (MongoDB `ecommerce_nosql`)

## Colecciones

### `col_users_adress` (direcciones de usuario)
| Campo | Tipo BSON | Requerido | Regla / Nota |
|---|---|---:|---|
| `_id` | objectId | sí | PK Mongo |
| `id_user` | int | sí | FK lógica a `tb_users.ID` (validada por API) |
| `id_people` | int | sí | FK lógica a `tb_people.person_ID` |
| `nombre_completo` | string | sí | 3-120 |
| `calle` | string | sí | 3-150 |
| `numero_exterior` | string | sí | 1-10 |
| `numero_interior` | string/null | no | max 10 |
| `colonia` | string | sí | 2-100 |
| `ciudad` | string | sí | 2-80 |
| `estado` | string | sí | 2-80 |
| `codigo_postal` | string | sí | regex `^[0-9]{5}$` |
| `pais` | string | sí | regex `^[A-Z]{2,3}$` |
| `tipo_direccion` | enum | sí | domicilio/entrega/facturacion/oficina |
| `activa` | bool | sí | estado lógico |
| `fecha_creacion` | date | sí | creación |
| `fecha_actualizacion` | date | sí | actualización |
| `origen_sql` | string | no | tabla origen SQL |

### `col_products_reviews` (reseñas de producto)
| Campo | Tipo BSON | Requerido | Regla / Nota |
|---|---|---:|---|
| `_id` | objectId | sí | PK Mongo |
| `id_product` | int | sí | FK lógica a `tb_products.ID` |
| `id_user` | int | sí | FK lógica a `tb_users.ID` |
| `id_people` | int | sí | FK lógica a `tb_people.person_ID` |
| `titulo` | string | no | 3-100 |
| `rating` | int | sí | 1-5 |
| `comentario` | string | sí | 5-1000 |
| `estado_moderacion` | enum | sí | pendiente/aprobado/rechazado |
| `fecha` | date | sí | fecha reseña |
| `activo` | bool | sí | estado lógico |
| `origen_sql` | string | no | origen SQL |

### `col_shipment_tracking` (seguimiento de envío)
| Campo | Tipo BSON | Requerido | Regla / Nota |
|---|---|---:|---|
| `_id` | objectId | sí | PK Mongo |
| `id_order` | int | sí | FK lógica a `tb_buyer_orders.ID` |
| `id_user` | int | sí | usuario |
| `id_people` | int | sí | persona |
| `tracking_number` | string | sí | 6-60 |
| `paqueteria` | string | sí | 2-80 |
| `estado` | enum | sí | pendiente/en_transito/entregado/devuelto/cancelado |
| `fecha_envio` | date | sí | envío |
| `fecha_entrega` | date/null | no | entrega |
| `historial` | array<object> | sí | min 1 evento `{fecha,estado,descripcion,ubicacion?}` |
| `direccion_entrega` | object | sí | `{ciudad,estado,codigo_postal,pais}` |
| `observaciones` | string | no | max 300 |
| `origen_sql` | string | no | origen SQL |
| `request_id` | string | no | correlación (usado por API híbrida) |
| `actor_id` | int/double/null | no | actor (API híbrida) |
| `actor_role` | string/null | no | rol actor (API híbrida) |

### `col_logs` (auditoría/trazabilidad real)
| Campo | Tipo BSON | Requerido | Regla / Nota |
|---|---|---:|---|
| `_id` | objectId | sí | PK Mongo |
| `fecha_hora` | date | sí | timestamp |
| `operacion` | enum | sí | CREATE/READ/UPDATE/DELETE/AUTH_DENIED |
| `usuario` | string | sí | usuario/app |
| `rol` | string | sí | rol actor |
| `ip` | string | sí | IP origen |
| `coleccion` | string | sí | recurso/colección |
| `documento_id` | string | sí | id afectado |
| `descripcion` | string | sí | descripción corta |
| `estado` | enum | sí | exitoso/denegado/error |
| `datos_anteriores` | object/array/null | no | snapshot previo (redactado) |
| `datos_posteriores` | object/array/null | no | snapshot posterior (redactado) |
| `correlation_id` | string/null | no | correlación |
| `request_id` | string/null | no | correlación SQL/NoSQL/API |
| `actor_id` | int/long/double/null | no | ID usuario autenticado |
| `actor_role` | string/null | no | rol autenticado |
| `outcome` | enum/null | no | success/error/denied |
| `http_status` | int/long/double/null | no | HTTP status |
| `source` | string/null | no | api/graphql/mongo/pg_trigger |
| `duration_ms` | int/long/double/null | no | duración |

## Vistas MongoDB (5)
- `vw_public_reviews`: reseñas aprobadas/activas.
- `vw_active_shipments`: envíos activos.
- `vw_user_addresses_active`: direcciones activas.
- `vw_products_rating_summary`: agregación de rating por producto.
- `vw_audit_logs_recent`: logs recientes.
