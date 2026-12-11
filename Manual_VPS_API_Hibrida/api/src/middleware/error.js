const { ZodError } = require('zod');

function notFound(_req, res) {
  res.status(404).json({ error: 'Not Found', message: 'Ruta no encontrada' });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(422).json({ error: 'ValidationError', message: 'Datos inválidos', details: err.issues.map(i => ({ path: i.path.join('.'), message: i.message })) });
  }
  // PG errors
  if (err && err.code) {
    if (err.code === '23505') return res.status(409).json({ error: 'Conflict', message: 'Conflicto: registro duplicado' });
    if (err.code === '23503') return res.status(409).json({ error: 'Conflict', message: 'Conflicto: referencia inválida (FK)' });
    if (err.code === '22P02' || err.code === '23502' || err.code === '23514') return res.status(400).json({ error: 'BadRequest', message: 'Datos inválidos para la base de datos' });
  }
  const status = err.status || 500;
  const payload = {
    error: err.name || 'Error',
    message: status >= 500 ? 'Error interno del servidor' : (err.message || 'Error'),
  };
  if (err.details) payload.details = err.details;
  if (status >= 500) console.error('[error]', req.requestId, err.message);
  return res.status(status).json(payload);
}

module.exports = { notFound, errorHandler };
