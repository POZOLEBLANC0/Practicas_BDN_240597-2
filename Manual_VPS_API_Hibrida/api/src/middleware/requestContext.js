const { v4: uuidv4 } = require('uuid');
const { redact, logEvent } = require('../utils/audit');
const { normalizeRole } = require('../utils/roles');

function requestContext(req, res, next) {
  req.requestId = req.header('x-request-id') || uuidv4();
  res.setHeader('x-request-id', req.requestId);
  // X-Client-App: web | mobile (default web for Swagger/browser)
  const app = String(req.header('x-client-app') || 'web').toLowerCase();
  req.clientApp = app === 'mobile' ? 'mobile' : 'web';
  req.dbUser = req.clientApp === 'mobile' ? 'app_mobile' : 'app_web';
  const start = Date.now();

  res.on('finish', () => {
    const url = req.originalUrl || '';
    // No registrar ruido/estaticos/health/docs
    if (url === '/health' || url === '/openapi.json') return;
    if (url.startsWith('/docs')) return;
    if (url.startsWith('/api/v1/logs')) return; // evitar recursion
    const method = req.method.toUpperCase();
    const status = res.statusCode;
    const isRead = method === 'GET';
    const isError = status >= 400;
    const isAuthDenial = status === 401 || status === 403;
    const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    const shouldLog = isRead || isError || isWrite;
    if (!shouldLog) return;
    const oper = isAuthDenial ? 'AUTH_DENIED' : (method === 'POST' ? 'CREATE' : method === 'PUT' || method === 'PATCH' ? 'UPDATE' : method === 'DELETE' ? 'DELETE' : 'READ');
    const estado = status >= 500 ? 'error' : (status >= 400 ? 'denegado' : 'exitoso');
    const outcome = status >= 500 ? 'error' : (status >= 400 ? 'denied' : 'success');
    const role = normalizeRole(req.user?.role || 'user_not_registered');
    const entry = {
      request_id: req.requestId,
      operacion: oper,
      usuario: req.user?.email || req.user?.nick || 'anonimo',
      rol: role,
      actor_id: req.user?.sub ?? null,
      actor_role: role,
      ip: req.ip || req.socket?.remoteAddress || '-',
      coleccion: 'api',
      documento_id: req.params?.id || req.params?.uid || req.params?.pid || req.params?.oid || '-',
      descripcion: `${method} ${url} -> ${status} [${req.clientApp}/${req.dbUser}]`,
      estado,
      outcome,
      http_status: status,
      source: 'api',
      duration_ms: Date.now() - start,
      datos_posteriores: ['POST', 'PUT', 'PATCH'].includes(method) ? redact(req.body) : null,
    };
    logEvent(entry).catch(() => {});
  });
  next();
}

module.exports = { requestContext };
