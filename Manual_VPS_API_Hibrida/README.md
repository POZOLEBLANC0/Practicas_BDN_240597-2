# Manual_VPS_API_Hibrida - API Híbrida SQL + NoSQL (E-Commerce UTXJ)

Implementación de la Unidad 3: API REST híbrida (PostgreSQL + MongoDB) con JWT/RBAC, auditoría correlacionada, Swagger/OpenAPI, GraphQL y suite de pruebas.

## Estructura

- pi/ - API REST Node.js + Express (/api/v1, Swagger en /docs).
- graphql/ - API GraphQL (Apollo Server) sobre MongoDB.
- mongodb/ - scripts de colecciones/roles/vistas MongoDB.
- sql/ - scripts SQL reproducibles (migración, auditoría, vistas).
- docs/ - OpenAPI, diccionarios, arquitectura y matriz de cobertura.
- 	ests/ - erify_all.js + esults.json.

## Requisitos
- Docker + Docker Compose
- Puerto disponibles (por defecto): 40080 PG, 40082 pgAdmin, 40085 Mongo, 40086 Mongo Express, 40087 GraphQL, 40088 API REST

## Configuración
1. Copiar variables:
   `ash
   cp .env.example .env
   `
2. Editar .env y reemplazar todos los CAMBIAR_* (no subir secretos reales).
3. Variables clave:
   - POSTGRES_DB=db_test_7b
   - JWT_SECRET=...
   - API_PORT=40088

## Despliegue (reproducible)
`ash
docker compose up -d --build
docker compose ps
`

## URLs de prueba
- API REST health: http://localhost:40088/health
- Swagger UI: http://localhost:40088/docs
- OpenAPI JSON: http://localhost:40088/openapi.json
- GraphQL: http://localhost:40087/graphql
- GraphQL health: http://localhost:40087/health
- pgAdmin: http://localhost:40082
- Mongo Express: http://localhost:40086

## Verificación rápida
`ash
# Health API REST
curl http://localhost:40088/health

# OpenAPI
curl http://localhost:40088/openapi.json

# GraphQL
curl -X POST http://localhost:40087/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ health }"}'

# Login API (ejemplo)
curl -X POST http://localhost:40088/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"usuario@correo.com","password":"clave"}'
`

## Scripts SQL (reproducibles)
- sql/01_schema_migrated_pg.sql - esquema/datos migrados a PostgreSQL 15.
- sql/02_audit_triggers_roles.sql - columnas de auditoría en 	b_logs, triggers y roles.
- sql/03_views_pg.sql - vistas migradas y vistas de lectura segura (w_*).

Aplicación manual (ejemplo):
`ash
psql -h localhost -p 40080 -U <usuario> -d db_test_7b -f sql/01_schema_migrated_pg.sql
psql -h localhost -p 40080 -U <usuario> -d db_test_7b -f sql/02_audit_triggers_roles.sql
psql -h localhost -p 40080 -U <usuario> -d db_test_7b -f sql/03_views_pg.sql
`

Aplicar tambien `sql/04_purchase_workflows.sql` despues de las migraciones 01-03 y antes de usar los flujos de compra:

```bash
psql -h localhost -p 40080 -U <usuario> -d db_test_7b -f sql/04_purchase_workflows.sql
```

## Flujos de compra simulados

Las operaciones de pago se simulan dentro de la API; no se conecta a un banco ni se deben usar datos reales de tarjetas.

1. Consultar productos disponibles con `GET /api/v1/products?available=true`.
2. Crear carrito e items; completar compra con `POST /api/v1/carts/{id}/checkout` (opcional: `shipping_cost`).
3. Guardar domicilio SQL con `POST /api/v1/users/{uid}/shipping-addresses`.
4. Crear metodo simulado en `POST /api/v1/payment-methods`; usar el tipo configurado en `tbc_payment_methods_types` (tarjeta, SPEI, efectivo o cupon). Para tarjetas de prueba de 16 digitos se guarda una referencia transformada, no el numero original.
5. Registrar cada pago/cuota en `POST /api/v1/orders/{id}/payments`; luego `POST /api/v1/orders/{id}/process` para aceptar el pedido. Un pago rechazado queda registrado y no impide continuar si ya existe un pago autorizado.
6. Usar `POST /api/v1/orders/{id}/cancellations` para cancelar cantidades y emitir el reembolso parcial; `POST /api/v1/orders/{id}/returns` para registrar articulos danados y solicitar reenvio (`reship: true`).
7. El flujo de recoleccion se representa con `shipment_type: "pickup"` y los estados `ready_for_pickup` / `picked_up` en `tb_shipments`.

Los endpoints dedicados validan inventario y propiedad del pedido. Evita modificar pagos, pedidos o items de carrito mediante el CRUD generico de `/api/v1/catalog`.

## MongoDB (esquemas/roles)
Los scripts mongodb/*.js se montan en /docker-entrypoint-initdb.d para inicialización.
Para aplicar esquema de col_logs (validación estricta) manualmente:
`ash
mongosh "mongodb://<user>:<pass>@localhost:40085/ecommerce_nosql?authSource=admin" --file mongodb/02_collections_schemas.js
`

## Pruebas automatizadas
Con la API levantada:
`ash
cd tests
node verify_all.js
`
Variables opcionales:
- API_BASE_URL (default http://localhost:40088)
- GRAPHQL_URL (default http://localhost:40087/graphql)

La evidencia se guarda en 	ests/results.json.

## Notas de seguridad
- No exponer .env ni credenciales.
- JWT Bearer en Swagger (Authorize) y en GraphQL (Authorization: Bearer <token>).
- 	b_logs es solo lectura por API.
- MySQL queda fuera de alcance en Unidad 3 (migrado a PostgreSQL).
