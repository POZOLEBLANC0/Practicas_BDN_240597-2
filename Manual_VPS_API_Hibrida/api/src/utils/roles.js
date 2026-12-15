const CANONICAL = {
  not_registered: 'user_not_registered',
  common: 'common_user',
  common_user: 'common_user',
  user_not_registered: 'user_not_registered',
  buyer: 'buyer',
  seller: 'seller',
  support: 'support',
  admin: 'admin',
  superadmin: 'superadmin',
};

function normalizeRole(role) {
  const v = String(role || '').trim().toLowerCase();
  return CANONICAL[v] || v || 'user_not_registered';
}

// Returns true if user's role matches any allowed role (accepting aliases).
function roleMatches(userRole, allowedRoles) {
  const u = normalizeRole(userRole);
  return allowedRoles.flat().some(r => normalizeRole(r) === u);
}

function expandRoles(roles) {
  // expand canonical names to include legacy aliases so SQL/IN checks also work
  const out = new Set();
  for (const r of roles.flat()) {
    const c = normalizeRole(r);
    out.add(c);
    if (c === 'common_user') out.add('common');
    if (c === 'user_not_registered') out.add('not_registered');
  }
  return [...out];
}

const ALL_ROLES = ['superadmin','admin','support','seller','buyer','common_user','user_not_registered'];
const REGISTERED_ROLES = ['superadmin','admin','support','seller','buyer','common_user'];

module.exports = { normalizeRole, roleMatches, expandRoles, ALL_ROLES, REGISTERED_ROLES };
