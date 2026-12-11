const { v4: uuidv4 } = require('uuid');
const { redact, logEvent } = require('../utils/audit');

function requestContext(req, res, next) {
  req.requestId = req.header('x-request-id') || uuidv4();
  res.setHeader('x-request-id', req.requestId);
  const start = Date.now();

  res.on('finish', () => {
    // Avoid recursion/noise when consulting logs
    if (req.originalUrl.startsWith('/api/v1/logs')) return;
    // Log READ and errors/denials; also log writes
    const method = req.method.toUpperCase();
    const isRead = method === 'GET';
    const status = res.statusCode;
    const isError = status >= 400;
    const isAuthDenial = status === 401 || status === 403;
    if (!isRead && !isError) {
      // writes are already audited by DB triggers / handlers; still record API event in mongo log for correlation
    }
    const oper = isAuthDenial ? 'AUTH_DENIED' : (method === 'POST' ? 'CREATE' : method === 'PUT' || method === 'PATCH' ? 'UPDATE' : method === 'DELETE' ? 'DELETE' : 'READ');
    // Only log READs, errors/denials, and write operations (all requests of interest)
    const shouldLog = isRead || isError || ['POST','PUT','PATCH','DELETE'].includes(method);
    if (!shouldLog) return;
    const estado = status >= 500 ? 'error' : (status >= 400 ? 'denegado' : 'exitoso');
    const outcome = status >= 500 ? 'error' : (status >= 400 ? 'denied' : 'success');
    const entry = {
      request_id: req.requestId,
      operacion: oper,
      usuario: req.user?.email || req.user?.nick || 'anonimo',
      rol: req.user?.role || 'not_registered',
      actor_id: req.user?.sub ?? null,
      actor_role: req.user?.role || 'not_registered',
      ip: req.ip || req.socket?.remoteAddress || '-',
      coleccion: 'api',
      documento_id: req.params?.id || req.params?.uid || req.params?.pid || req.params?.oid || '-',
      descripcion: `${method} ${req.originalUrl} -> ${status}`,
      estado,
      outcome,
      http_status: status,
      source: 'api',
      duration_ms: Date.now() - start,
      datos_posteriores: ['POST','PUT','PATCH'].includes(method) ? redact(req.body) : null,
    };
    logEvent(entry).catch(() => {});
  });
  next();
}

module.exports = { requestContext };
