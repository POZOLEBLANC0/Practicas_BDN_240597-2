const { verifyToken } = require('../utils/auth');
const { ApiError } = require('../utils/http');

function parseBearer(req) {
  const h = req.header('authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

function optionalAuth(req, _res, next) {
  const token = parseBearer(req);
  if (!token) {
    req.user = { sub: null, role: 'not_registered', anonymous: true };
    return next();
  }
  try {
    const payload = verifyToken(token);
    req.user = {
      sub: payload.sub ?? null,
      role: payload.rol || payload.role || 'common',
      email: payload.email,
      nick: payload.nick,
      anonymous: false,
    };
    return next();
  } catch (e) {
    return next(new ApiError(401, 'Token inválido o expirado'));
  }
}

function requireAuth(req, _res, next) {
  if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticación requerida'));
  return next();
}

// Alias name asked by prompt
const authMiddleware = requireAuth;

function requireRole(...roles) {
  const allowed = roles.flat();
  return (req, _res, next) => {
    if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticación requerida'));
    if (!allowed.includes(req.user.role)) return next(new ApiError(403, 'No tienes permisos para esta acción'));
    return next();
  };
}

function requireOwnershipOrRole(getOwnerId, ...roles) {
  const allowed = roles.flat();
  return async (req, _res, next) => {
    try {
      if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticación requerida'));
      if (allowed.includes(req.user.role)) return next();
      const ownerId = await getOwnerId(req);
      if (ownerId != null && String(ownerId) === String(req.user.sub)) return next();
      return next(new ApiError(403, 'No eres propietario del recurso'));
    } catch (e) { return next(e); }
  };
}

module.exports = { optionalAuth, requireAuth, authMiddleware, requireRole, requireOwnershipOrRole };
