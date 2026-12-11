const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

async function verifyPassword(plain, stored) {
  if (stored == null) return false;
  const s = String(stored);
  // bcrypt hash
  if (s.startsWith('$2a$') || s.startsWith('$2b$') || s.startsWith('$2y$')) {
    return bcrypt.compare(String(plain), s);
  }
  // legacy/plain fallback for existing seed users
  return String(plain) === s;
}

async function hashPassword(plain) {
  return bcrypt.hash(String(plain), 10);
}

module.exports = { signToken, verifyToken, verifyPassword, hashPassword };
