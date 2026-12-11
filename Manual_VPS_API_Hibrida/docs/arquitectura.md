# Arquitectura - API Híbrida E-Commerce (Unidad 3)

## Visión general
Sistema híbrido donde PostgreSQL es la fuente transaccional (25 tablas e-commerce) y MongoDB almacena documentos flexibles (direcciones, reseñas, tracking y logs). La API REST orquesta ambos motores bajo un mismo `request_id` para trazabilidad end-to-end.

## Diagrama de flujo (Mermaid)
```mermaid
flowchart LR
  C[Cliente / Frontend / Postman] --> SW[Swagger UI /docs]
  C --> API[API REST Express /api/v1\nJWT + RBAC + Zod]
  C --> GQL[GraphQL Apollo /graphql\nJWT/x-role control]

  SW --> API
  API -->|SQL transaccional| PG[(PostgreSQL 15\n25 tablas + vistas + triggers)]
  API -->|Documentos flexibles| MG[(MongoDB\necommerce_nosql)]
  GQL -->|Consultas/Mutations| MG

  PG -->|AFTER triggers\nINSERT audit| TBL[(tb_logs SQL)]
  API -->|middleware auditoría| CLOG[(col_logs Mongo)]
  GQL -->|conAuditoria| CLOG

  API -.->|SET LOCAL app.request_id/actor_id/actor_role| PG
  API -.->|request_id en payload/log| MG
```

## Flujo de request (REST)
1. Cliente llama `/api/v1/*` (opcional `Authorization: Bearer <JWT>`).
2. Middleware asigna `requestId` (UUID) y contexto de usuario (rol `not_registered` si anónimo).
3. Auth/RBAC valida JWT y rol; ownership cuando aplica.
4. Para SQL: `withRequestContext` abre transacción y ejecuta `SET LOCAL app.request_id/actor_id/actor_role`.
5. Operación de negocio:
   - SQL CRUD / vistas
   - NoSQL CRUD (con validación FK previa en PostgreSQL)
   - Híbrido (ej. `POST /orders`: SQL + Mongo tracking, mismo `request_id`)
6. Auditoría central registra evento en `col_logs` (Mongo) y `tb_logs` (SQL) con redacción de secretos.
7. Respuesta JSON con código HTTP exacto; errores sin stack trace.

## Componentes
- **API REST (`api_jhon`)**: Express, JWT, RBAC, Zod, Swagger, simulación, logs.
- **GraphQL (`graphql_jhon`)**: Apollo Server 3, consultas sobre Mongo, auditoría `col_logs`, soporte JWT Bearer + control anti-escalamiento.
- **PostgreSQL (`postgres_jhon`)**: datos transaccionales, vistas, triggers de auditoría.
- **MongoDB (`mongodb_bitwatt`)**: colecciones con `$jsonSchema` estricto, vistas, logs.
- **pgAdmin / Mongo Express**: administración.

## Seguridad
- JWT `{sub, rol, iat, exp}`.
- 401 sin/invalid token en rutas protegidas; 403 por rol/propiedad.
- `tb_logs` de solo lectura en API.
- Redacción de `password/token/authorization/cookie` en auditoría.
- GraphQL: sin JWT válido no puede escalar a `admin/superadmin`.

## Correlación SQL/NoSQL
- `request_id` viaja por: header/response `x-request-id`, `SET LOCAL` en PostgreSQL, `col_logs.request_id`, `tb_logs.request_id`, y documentos híbridos (ej. tracking).
- Endpoint de consulta: `GET /api/v1/logs/requests/:requestId`.

## Puertos (default)
- 40080 PostgreSQL
- 40082 pgAdmin
- 40085 MongoDB
- 40086 Mongo Express
- 40087 GraphQL
- 40088 API REST
