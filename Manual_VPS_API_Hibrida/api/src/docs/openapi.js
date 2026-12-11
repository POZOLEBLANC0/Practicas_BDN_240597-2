function qStr(name, required=false){ return { name, in:'query', required, schema:{ type:'string' } }; }
function qInt(name, required=false){ return { name, in:'query', required, schema:{ type:'integer' } }; }
function qNum(name, required=false){ return { name, in:'query', required, schema:{ type:'number' } }; }
const qPage = { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } };
const qLimit = { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } };
function body(example){ return { required: false, content: { 'application/json': { schema: { type:'object', additionalProperties: true, example: example || {} } } } }; }
function simBody(){ return body({ count: 5, batch: 5, dryRun: false }); }

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'UTXJ E-Commerce Hybrid API',
    version: '1.0.0',
    description: 'API REST hibrida SQL (PostgreSQL) + NoSQL (MongoDB) con auditoria correlacionada por request_id.'
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': { get: { summary: 'Health', security: [], responses: { '200': { description: 'OK' }, '503': { description: 'Degraded' } } } },
    '/api/v1/auth/login': { post: { summary: 'Login', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string', example: 'test_superadmin@utxj.test' }, nick: { type: 'string' }, password: { type: 'string', example: 'Test1234!' } }, required: ['password'] } } } }, responses: { '200': { description: 'JWT' }, '401': { description: 'Credenciales invalidas' } } } },
    '/api/v1/auth/register': { post: { summary: 'Registro de usuario y persona (buyer/common)', description: 'Los datos personales son opcionales; si se envían, first_name y last_name son requeridos y se crea también el registro en tb_people.', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string', format: 'email' }, nick: { type: 'string' }, password: { type: 'string' }, role: { type: 'string', enum: ['buyer','common'] }, courtesy_title: { type: 'string', maxLength: 20 }, first_name: { type: 'string', maxLength: 150 }, last_name: { type: 'string', maxLength: 150 }, phone: { type: 'string', maxLength: 25 }, birth_date: { type: 'string', format: 'date' }, gender: { type: 'string', enum: ['Hombre','Mujer','Prefiero no decirlo'] }, country_code: { type: 'string', minLength: 2, maxLength: 2 } }, required: ['email','nick','password'] } } } }, responses: { '201': { description: 'Usuario creado; incluye person cuando se enviaron datos personales' }, '409': { description: 'Conflicto' } } } },
    '/api/v1/people': { post: { summary: 'Crear persona para un usuario existente', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { user_id: { type: 'integer' }, courtesy_title: { type: 'string', maxLength: 20 }, first_name: { type: 'string', maxLength: 150 }, last_name: { type: 'string', maxLength: 150 }, phone: { type: 'string', maxLength: 25 }, birth_date: { type: 'string', format: 'date' }, gender: { type: 'string', enum: ['Hombre','Mujer','Prefiero no decirlo'] }, country_code: { type: 'string', minLength: 2, maxLength: 2 } }, required: ['user_id','first_name','last_name'] } } } }, responses: { '201': { description: 'Creado' }, '422': { description: 'Datos inválidos' }, '409': { description: 'Conflicto' } } } },
    '/api/v1/auth/me': { get: { summary: 'Perfil autenticado', responses: { '200': { description: 'OK' }, '401': { description: 'No auth' } } } },

    '/api/v1/users': { get: { summary: 'Listar usuarios', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear usuario', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/users/{id}': { get: { summary: 'Obtener usuario', responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } }, patch: { summary: 'Actualizar usuario', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar usuario', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/products': { get: { summary: 'Listar productos (filtros categoria/precio/vendedor/q)', security: [], parameters: [qPage,qLimit, qStr('categoria'), qStr('q'), qNum('min'), qNum('max'), qInt('vendedor')], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear producto', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/products/{id}': { get: { summary: 'Obtener producto', security: [], responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } }, patch: { summary: 'Actualizar producto', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar producto', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/categories': { get: { summary: 'Listar categorias', security: [], parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear categoria', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/categories/{id}': { get: { summary: 'Obtener categoria', security: [], responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/carts': { get: { summary: 'Listar carritos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear carrito', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/carts/{id}': { get: { summary: 'Detalle carrito', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },
    '/api/v1/carts/{id}/items': { get: { summary: 'Items del carrito', responses: { '200': { description: 'OK' } } }, post: { summary: 'Agregar item', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/carts/{id}/items/{productId}': { patch: { summary: 'Actualizar item', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar item (query provider_ID)', parameters: [qInt('provider_ID', true)], responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/orders': { get: { summary: 'Listar pedidos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear pedido + items (hibrido SQL+Mongo tracking)', requestBody: body({ user_id: 1, items: [{ product_id: 1, quantity: 1 }] }), responses: { '201': { description: 'Creado' }, '202': { description: 'Creado con tracking pendiente' } } } },
    '/api/v1/orders/{id}': { get: { summary: 'Detalle pedido', responses: { '200': { description: 'OK' } } } },
    '/api/v1/orders/{id}/status': { patch: { summary: 'Cambiar estado de pedido', requestBody: body({ status: 'pagado' }), responses: { '200': { description: 'OK' } } } },

    '/api/v1/payments': { get: { summary: 'Listar pagos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear pago', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/payments/{id}': { get: { summary: 'Detalle pago', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/payment-methods': { get: { summary: 'Listar metodos de pago', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/payment-methods/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/shipments': { get: { summary: 'Listar envios', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear envio', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/shipments/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/cancellations': { get: { summary: 'Listar cancelaciones', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/cancellations/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/catalog': { get: { summary: 'Lista recursos (25 tablas)', security: [], responses: { '200': { description: 'OK' } } } },
    '/api/v1/catalog/{table}': { get: { summary: 'Listar registros de tabla (cobertura 25)', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Insertar registro', requestBody: body({}), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/catalog/{table}/{id}': { get: { summary: 'Obtener registro', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/users/{uid}/addresses': { get: { summary: 'Listar direcciones (Mongo)', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear direccion (valida FK usuario en SQL)', requestBody: body({ calle: 'Av 1', ciudad: 'Xicotepec', estado: 'Puebla', cp: '73080', pais: 'MX' }), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/users/{uid}/addresses/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/products/{pid}/reviews': { get: { summary: 'Listar resenas', security: [], parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear resena (valida FK SQL)', requestBody: body({ id_usuario: 1, rating: 5, comentario: 'ok' }), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/products/{pid}/reviews/{id}': { get: { summary: 'Detalle', security: [], responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/orders/{oid}/tracking': { get: { summary: 'Tracking por pedido', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear tracking', requestBody: body({ estado_actual: 'en_preparacion' }), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/orders/{oid}/tracking/{id}': { patch: { summary: 'Actualizar / agregar evento historial', requestBody: body({ estado_actual: 'en_transito' }), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar (admin/superadmin)', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/users/{id}/profile': { get: { summary: 'Perfil hibrido (SQL+Mongo)', responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } } },
    '/api/v1/products/{id}/detail': { get: { summary: 'Detalle hibrido producto + reviews/avg', security: [], responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } } },
    '/api/v1/orders/{id}/detail': { get: { summary: 'Detalle hibrido pedido+items+tracking', responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } } },

    '/api/v1/simulation/users': { post: { summary: 'Simular usuarios (superadmin)', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/products': { post: { summary: 'Simular productos', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/orders': { post: { summary: 'Simular pedidos', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/addresses': { post: { summary: 'Simular domicilios (Mongo)', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/reviews': { post: { summary: 'Simular resenas (Mongo)', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/shipment-tracking': { post: { summary: 'Simular tracking (Mongo)', requestBody: simBody(), responses: { '201': { description: 'Job' } } } },
    '/api/v1/simulation/full': { post: { summary: 'Simulacion full (202 jobId)', requestBody: simBody(), responses: { '202': { description: 'Job async' } } } },
    '/api/v1/simulation/jobs/{id}': { get: { summary: 'Estado de job', responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } } },
    '/api/v1/simulation/statistics': { get: { summary: 'Estadisticas simulacion', responses: { '200': { description: 'OK' } } } },
    

    '/api/v1/logs/sql': { get: { summary: 'Logs SQL', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } } },
    '/api/v1/logs/nosql': { get: { summary: 'Logs NoSQL', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } } },
    '/api/v1/logs': { get: { summary: 'Logs hibridos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } } },
    '/api/v1/logs/requests/{requestId}': { get: { summary: 'Correlacion por requestId', responses: { '200': { description: 'OK' } } } },
    '/api/v1/logs/statistics': { get: { summary: 'Estadisticas de logs', responses: { '200': { description: 'OK' } } } }
  }
};

function paramDef(name) {
  if (name === 'requestId') return { name, in: 'path', required: true, schema: { type: 'string' }, description: 'UUID de correlacion (request_id)' };
  if (name === 'table') return { name, in: 'path', required: true, schema: { type: 'string' }, description: 'Nombre de tabla/vista permitida (ver /api/v1/catalog)' };
  if (name === 'productId') return { name, in: 'path', required: true, schema: { type: 'integer' }, description: 'ID de producto' };
  return { name, in: 'path', required: true, schema: { type: 'integer' }, description: 'Parametro de ruta ' + name };
}

for (const [pathKey, methods] of Object.entries(spec.paths)) {
  const pathParams = [...pathKey.matchAll(/\{([^}]+)\}/g)].map(m => m[1]);
  for (const [method, op] of Object.entries(methods)) {
    if (!op || typeof op !== 'object') continue;
    if (!op.responses || typeof op.responses !== 'object') op.responses = { '200': { description: 'OK' } };
    const existing = new Set((op.parameters || []).filter(p => p && p.in === 'path').map(p => p.name));
    const missing = pathParams.filter(p => !existing.has(p)).map(paramDef);
    if (missing.length) op.parameters = [...missing, ...(op.parameters || [])];
    if (['post','put','patch'].includes(method) && !op.requestBody) {
      op.requestBody = body({});
    }
  }
}

module.exports = spec;
