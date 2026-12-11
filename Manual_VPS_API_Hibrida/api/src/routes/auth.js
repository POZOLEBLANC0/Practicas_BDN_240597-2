const express = require('express');
const { z } = require('zod');
const { query, withRequestContext } = require('../services/pg');
const { signToken, verifyPassword, hashPassword } = require('../utils/auth');
const { asyncHandler, ApiError } = require('../utils/http');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email().optional(),
  nick: z.string().min(1).optional(),
  password: z.string().min(1),
}).refine(d => d.email || d.nick, { message: 'email o nick requerido' });

router.post('/login', asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body);
  const { rows } = await query(
    `SELECT "ID","email","nick","password","status" FROM tb_users WHERE ${body.email ? '"email"=$1' : '"nick"=$1'} LIMIT 1`,
    [body.email || body.nick]
  );
  const user = rows[0];
  if (!user) throw new ApiError(401, 'Credenciales inválidas');
  if (user.status === false) throw new ApiError(403, 'Usuario inactivo');
  const ok = await verifyPassword(body.password, user.password);
  if (!ok) throw new ApiError(401, 'Credenciales inválidas');

  // determine role from pg roles membership if possible; fallback to 'buyer'
  let role = 'buyer';
  try {
    const r = await query(`SELECT r.rolname FROM pg_roles r JOIN pg_auth_members m ON m.roleid=r.oid JOIN pg_roles u ON u.oid=m.member WHERE u.rolname=$1`, [user.nick]);
    const roles = r.rows.map(x => x.rolname);
    const priority = ['superadmin','admin','seller','support','buyer','common','not_registered'];
    role = priority.find(p => roles.includes(p)) || (roles[0] || 'buyer');
  } catch (_) { /* ignore */ }

  const token = signToken({ sub: user.ID, rol: role, email: user.email, nick: user.nick });
  await withRequestContext({ requestId: req.requestId, actorId: user.ID, actorRole: role }, async (client) => {
    await client.query('UPDATE tb_users SET "last_login" = NOW() WHERE "ID"=$1', [user.ID]);
  }).catch(()=>{});

  res.json({ token, user: { id: user.ID, email: user.email, nick: user.nick, role } });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT "ID","email","nick","creation_date","last_update","last_login","status" FROM tb_users WHERE "ID"=$1`, [req.user.sub]);
  if (!rows[0]) throw new ApiError(404, 'Usuario no encontrado');
  res.json({ ...rows[0], role: req.user.role });
}));

const registerSchema = z.object({
  email: z.string().email(),
  nick: z.string().min(2).max(50),
  password: z.string().min(4).max(100),
  role: z.enum(['buyer','common']).optional(),
});

router.post('/register', asyncHandler(async (req, res) => {
  const body = registerSchema.parse(req.body);
  // block privilege escalation: force buyer/common
  const role = body.role === 'common' ? 'common' : 'buyer';
  const hashed = await hashPassword(body.password);
  const ctx = { requestId: req.requestId, actorId: null, actorRole: 'not_registered' };
  const user = await withRequestContext(ctx, async (client) => {
    const exists = await client.query('SELECT "ID" FROM tb_users WHERE email=$1 OR nick=$2 LIMIT 1', [body.email, body.nick]);
    if (exists.rows[0]) throw new ApiError(409, 'Email o nick ya existe');
    const ins = await client.query(
      `INSERT INTO tb_users (email, nick, password, status) VALUES ($1,$2,$3,true) RETURNING "ID","email","nick","creation_date","status"`,
      [body.email, body.nick, hashed]
    );
    return ins.rows[0];
  });
  const token = signToken({ sub: user.ID, rol: role, email: user.email, nick: user.nick });
  res.status(201).json({ token, user: { ...user, role } });
}));

module.exports = router;
