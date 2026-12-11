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
