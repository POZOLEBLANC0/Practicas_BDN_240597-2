function qStr(name, required=false){ return { name, in:'query', required, schema:{ type:'string' } }; }
function qInt(name, required=false){ return { name, in:'query', required, schema:{ type:'integer' } }; }
function qNum(name, required=false){ return { name, in:'query', required, schema:{ type:'number' } }; }
const qPage = { name: 'page', in: 'query', required: false, schema: { type: 'integer', minimum: 1, default: 1 } };
const qLimit = { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } };
function body(example){ return { required: false, content: { 'application/json': { schema: { type:'object', additionalProperties: true, example: example || {} } } } }; }
function jsonBody(properties, requiredFields=[], required=true){ return { required, content: { 'application/json': { schema: { type: 'object', properties, ...(requiredFields.length ? { required: requiredFields } : {}) } } } }; }
function simBody(){ return jsonBody({ count: { type: 'integer', minimum: 1, maximum: 5000, default: 10 }, seed: { type: 'integer' }, batchSize: { type: 'integer', minimum: 1, maximum: 500, default: 50 } }, [], false); }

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
    '/api/v1/auth/login': { post: { summary: 'Login', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string', format: 'email', example: 'test_superadmin@utxj.test' }, nick: { type: 'string' }, password: { type: 'string', example: 'Test1234!' } }, required: ['password'], anyOf: [{ required: ['email'] }, { required: ['nick'] }] } } } }, responses: { '200': { description: 'JWT' }, '401': { description: 'Credenciales invalidas' } } } },
    '/api/v1/auth/register': { post: { summary: 'Registro de usuario y persona (buyer/common)', description: 'Los datos personales son opcionales; si se envían, first_name y last_name son requeridos y se crea también el registro en tb_people.', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string', format: 'email' }, nick: { type: 'string' }, password: { type: 'string' }, role: { type: 'string', enum: ['buyer','common'] }, courtesy_title: { type: 'string', maxLength: 20 }, first_name: { type: 'string', maxLength: 150 }, last_name: { type: 'string', maxLength: 150 }, phone: { type: 'string', maxLength: 25 }, birth_date: { type: 'string', format: 'date' }, gender: { type: 'string', enum: ['Hombre','Mujer','Prefiero no decirlo'] }, country_code: { type: 'string', minLength: 2, maxLength: 2 } }, required: ['email','nick','password'] } } } }, responses: { '201': { description: 'Usuario creado; incluye person cuando se enviaron datos personales' }, '409': { description: 'Conflicto' } } } },
    '/api/v1/people': { post: { summary: 'Crear persona para un usuario existente', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { user_id: { type: 'integer' }, courtesy_title: { type: 'string', maxLength: 20 }, first_name: { type: 'string', maxLength: 150 }, last_name: { type: 'string', maxLength: 150 }, phone: { type: 'string', maxLength: 25 }, birth_date: { type: 'string', format: 'date' }, gender: { type: 'string', enum: ['Hombre','Mujer','Prefiero no decirlo'] }, country_code: { type: 'string', minLength: 2, maxLength: 2 } }, required: ['user_id','first_name','last_name'] } } } }, responses: { '201': { description: 'Creado' }, '422': { description: 'Datos inválidos' }, '409': { description: 'Conflicto' } } } },
    '/api/v1/auth/me': { get: { summary: 'Perfil autenticado', responses: { '200': { description: 'OK' }, '401': { description: 'No auth' } } } },

    '/api/v1/users': { get: { summary: 'Listar usuarios', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear usuario', requestBody: jsonBody({ email: { type: 'string', format: 'email' }, nick: { type: 'string', minLength: 2 }, password: { type: 'string', minLength: 4 }, status: { type: 'boolean', default: true } }, ['email','nick','password']), responses: { '201': { description: 'Creado' }, '409': { description: 'Email o nick ya existe' } } } },
    '/api/v1/users/{id}': { get: { summary: 'Obtener usuario', responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } }, patch: { summary: 'Actualizar usuario', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar usuario', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/products': { get: { summary: 'Listar productos (filtros categoria/precio/vendedor/q)', security: [], parameters: [qPage,qLimit, qStr('categoria'), qStr('q'), qNum('min'), qNum('max'), qInt('vendedor')], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear producto', requestBody: jsonBody({ SKU: { type: 'string', minLength: 1 }, name: { type: 'string', minLength: 1 }, description: { type: 'string', nullable: true }, current_price: { type: 'number', minimum: 0, default: 0 }, current_stock: { type: 'integer', minimum: 0, default: 0 }, status: { type: 'boolean', default: true } }, ['SKU','name']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/products/{id}': { get: { summary: 'Obtener producto', security: [], responses: { '200': { description: 'OK' }, '404': { description: 'No encontrado' } } }, patch: { summary: 'Actualizar producto', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar producto', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/categories': { get: { summary: 'Listar categorias', security: [], parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear categoria', requestBody: jsonBody({ name: { type: 'string', minLength: 1 }, description: { type: 'string', nullable: true }, sup_id_category: { type: 'integer', nullable: true }, status: { type: 'boolean', default: true } }, ['name']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/categories/{id}': { get: { summary: 'Obtener categoria', security: [], responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/carts': { get: { summary: 'Listar carritos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear carrito', description: 'El usuario autenticado crea su propio carrito; solo superadmin/admin pueden especificar user_ID.', requestBody: jsonBody({ user_ID: { type: 'integer' }, status: { type: 'boolean', default: true } }), responses: { '201': { description: 'Creado' }, '409': { description: 'El usuario ya tiene carrito' } } } },
    '/api/v1/carts/{id}': { get: { summary: 'Detalle carrito', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },
    '/api/v1/carts/{id}/items': { get: { summary: 'Items del carrito', responses: { '200': { description: 'OK' } } }, post: { summary: 'Agregar item', requestBody: jsonBody({ product_ID: { type: 'integer' }, provider_ID: { type: 'integer' }, quantity: { type: 'integer', minimum: 1 } }, ['product_ID','provider_ID','quantity']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/carts/{id}/items/{productId}': { patch: { summary: 'Actualizar item', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar item (query provider_ID)', parameters: [qInt('provider_ID', true)], responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/orders': { get: { summary: 'Listar pedidos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear pedido + items (hibrido SQL+Mongo tracking)', requestBody: jsonBody({ seller_ID: { type: 'integer' }, subtotal: { type: 'number', minimum: 0, default: 0 }, shipping_cost: { type: 'number', minimum: 0, default: 0 }, fulfillment_status: { type: 'string', enum: ['Pending','Accepted','Preparing','Sent','Delivered','Canceled','Returned'], default: 'Pending' }, items: { type: 'array', minItems: 1, items: { type: 'object', properties: { product_ID: { type: 'integer' }, provider_ID: { type: 'integer' }, product_name: { type: 'string', minLength: 1 }, quantity: { type: 'integer', minimum: 1 }, unit_price: { type: 'number', minimum: 0 } }, required: ['product_ID','provider_ID','product_name','quantity','unit_price'] } } }, ['seller_ID','items']), responses: { '201': { description: 'Creado' }, '202': { description: 'Creado con tracking pendiente' } } } },
    '/api/v1/orders/{id}': { get: { summary: 'Detalle pedido', responses: { '200': { description: 'OK' } } } },
    '/api/v1/orders/{id}/status': { patch: { summary: 'Cambiar estado de pedido', requestBody: body({ status: 'pagado' }), responses: { '200': { description: 'OK' } } } },

    '/api/v1/payments': { get: { summary: 'Listar pagos', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear pago', requestBody: jsonBody({ order_ID: { type: 'integer' }, user_payment_method_ID: { type: 'integer', nullable: true }, amount: { type: 'number', minimum: 0, nullable: true }, status: { type: 'boolean', default: true } }, ['order_ID']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/payments/{id}': { get: { summary: 'Detalle pago', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/payment-methods': { get: { summary: 'Listar metodos de pago', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear método de pago del usuario autenticado', requestBody: jsonBody({ user_ID: { type: 'integer', description: 'Solo superadmin/admin pueden asignar otro usuario' }, payment_method_type_ID: { type: 'integer' }, provider: { type: 'string', minLength: 1 }, provider_method_ref: { type: 'string', minLength: 1 }, label: { type: 'string', nullable: true }, last_four: { type: 'string', minLength: 4, maxLength: 4, nullable: true }, is_default: { type: 'boolean', default: false }, status: { type: 'boolean', default: true } }, ['payment_method_type_ID','provider','provider_method_ref']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/payment-methods/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/shipments': { get: { summary: 'Listar envios', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear envío', requestBody: jsonBody({ order_ID: { type: 'integer' }, address_ID: { type: 'integer', nullable: true }, carrier: { type: 'string', nullable: true }, tracking_number: { type: 'string', nullable: true }, status: { type: 'boolean', default: true } }, ['order_ID']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/shipments/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/cancellations': { get: { summary: 'Listar cancelaciones', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear cancelación', requestBody: jsonBody({ order_ID: { type: 'integer' }, reason: { type: 'string', nullable: true }, status: { type: 'boolean', default: true } }, ['order_ID']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/cancellations/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/catalog': { get: { summary: 'Lista recursos (25 tablas)', security: [], responses: { '200': { description: 'OK' } } } },
    '/api/v1/catalog/{table}': { get: { summary: 'Listar registros de tabla (cobertura 25)', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Insertar registro', description: 'El objeto acepta las columnas editables de la tabla indicada; consulta /api/v1/catalog para los recursos disponibles.', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', description: 'Envía una o más columnas editables de la tabla indicada en la ruta.', additionalProperties: true, minProperties: 1 } } } }, responses: { '201': { description: 'Creado' } } } },
    '/api/v1/catalog/{table}/{id}': { get: { summary: 'Obtener registro', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/users/{uid}/addresses': { get: { summary: 'Listar direcciones (Mongo)', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear dirección (valida FK usuario en SQL)', requestBody: jsonBody({ id_people: { type: 'integer', minimum: 1 }, nombre_completo: { type: 'string', minLength: 3, maxLength: 120 }, calle: { type: 'string', minLength: 3, maxLength: 150 }, numero_exterior: { type: 'string', minLength: 1, maxLength: 10 }, numero_interior: { type: 'string', maxLength: 10, nullable: true }, colonia: { type: 'string', minLength: 2, maxLength: 100 }, ciudad: { type: 'string', minLength: 2, maxLength: 80 }, estado: { type: 'string', minLength: 2, maxLength: 80 }, codigo_postal: { type: 'string', pattern: '^[0-9]{5}$' }, pais: { type: 'string', pattern: '^[A-Z]{2,3}$' }, tipo_direccion: { type: 'string', enum: ['domicilio','entrega','facturacion','oficina'] }, activa: { type: 'boolean', default: true }, origen_sql: { type: 'string', maxLength: 120 } }, ['id_people','nombre_completo','calle','numero_exterior','colonia','ciudad','estado','codigo_postal','pais','tipo_direccion']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/users/{uid}/addresses/{id}': { get: { summary: 'Detalle', responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/products/{pid}/reviews': { get: { summary: 'Listar resenas', security: [], parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear reseña (valida FK SQL)', requestBody: jsonBody({ id_user: { type: 'integer', minimum: 1 }, id_people: { type: 'integer', minimum: 1 }, titulo: { type: 'string', minLength: 3, maxLength: 100 }, rating: { type: 'integer', minimum: 1, maximum: 5 }, comentario: { type: 'string', minLength: 5, maxLength: 1000 }, estado_moderacion: { type: 'string', enum: ['pendiente','aprobado','rechazado'] }, activo: { type: 'boolean', default: true }, origen_sql: { type: 'string', maxLength: 120 } }, ['id_user','id_people','rating','comentario']), responses: { '201': { description: 'Creado' } } } },
    '/api/v1/products/{pid}/reviews/{id}': { get: { summary: 'Detalle', security: [], responses: { '200': { description: 'OK' } } }, patch: { summary: 'Actualizar', requestBody: body({}), responses: { '200': { description: 'OK' } } }, delete: { summary: 'Eliminar', responses: { '200': { description: 'Eliminado' } } } },

    '/api/v1/orders/{oid}/tracking': { get: { summary: 'Tracking por pedido', parameters: [qPage,qLimit], responses: { '200': { description: 'OK' } } }, post: { summary: 'Crear tracking', requestBody: jsonBody({ id_user: { type: 'integer', minimum: 1 }, id_people: { type: 'integer', minimum: 1 }, tracking_number: { type: 'string', minLength: 6, maxLength: 60 }, paqueteria: { type: 'string', minLength: 2, maxLength: 80 }, estado: { type: 'string', enum: ['pendiente','en_transito','entregado','devuelto','cancelado'] }, fecha_envio: { type: 'string', format: 'date-time' }, fecha_entrega: { type: 'string', format: 'date-time', nullable: true }, historial: { type: 'array', minItems: 1, items: { type: 'object', properties: { fecha: { type: 'string', format: 'date-time' }, estado: { type: 'string', minLength: 3, maxLength: 30 }, descripcion: { type: 'string', minLength: 3, maxLength: 200 }, ubicacion: { type: 'string', maxLength: 100 } }, required: ['fecha','estado','descripcion'] } }, direccion_entrega: { type: 'object', properties: { ciudad: { type: 'string', minLength: 2, maxLength: 80 }, estado: { type: 'string', minLength: 2, maxLength: 80 }, codigo_postal: { type: 'string', pattern: '^[0-9]{5}$' }, pais: { type: 'string', pattern: '^[A-Z]{2,3}$' } }, required: ['ciudad','estado','codigo_postal','pais'] }, observaciones: { type: 'string', maxLength: 300 }, origen_sql: { type: 'string', maxLength: 120 } }, ['id_user','id_people','tracking_number','paqueteria','estado','fecha_envio','historial','direccion_entrega']), responses: { '201': { description: 'Creado' } } } },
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
