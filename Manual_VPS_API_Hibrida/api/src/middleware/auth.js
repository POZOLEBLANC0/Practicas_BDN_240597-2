const { verifyToken } = require('../utils/auth');
const { ApiError } = require('../utils/http');
const { normalizeRole, roleMatches } = require('../utils/roles');

function parseBearer(req) {
  const h = req.header('authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

function optionalAuth(req, _res, next) {
  const token = parseBearer(req);
  if (!token) {
    req.user = { sub: null, role: 'user_not_registered', anonymous: true };
    return next();
  }
  try {
    const payload = verifyToken(token);
    req.user = {
      sub: payload.sub ?? null,
      role: normalizeRole(payload.rol || payload.role || 'common_user'),
      email: payload.email,
      nick: payload.nick,
      anonymous: false,
    };
    return next();
  } catch (e) {
    return next(new ApiError(401, 'Token invalido o expirado'));
  }
}

function requireAuth(req, _res, next) {
  if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticacion requerida'));
  return next();
}

// Alias name asked by prompt
const authMiddleware = requireAuth;

function requireRole(...roles) {
  const allowed = roles.flat();
  return (req, _res, next) => {
    if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticacion requerida'));
    if (!roleMatches(req.user.role, allowed)) return next(new ApiError(403, 'No tienes permisos para esta accion'));
    return next();
  };
}

function requireOwnershipOrRole(getOwnerId, ...roles) {
  const allowed = roles.flat();
  return async (req, _res, next) => {
    try {
      if (!req.user || req.user.anonymous) return next(new ApiError(401, 'Autenticacion requerida'));
      if (roleMatches(req.user.role, allowed)) return next();
      const ownerId = await getOwnerId(req);
      if (ownerId != null && String(ownerId) === String(req.user.sub)) return next();
      return next(new ApiError(403, 'No eres propietario del recurso'));
    } catch (e) { return next(e); }
  };
}

module.exports = { optionalAuth, requireAuth, authMiddleware, requireRole, requireOwnershipOrRole };
