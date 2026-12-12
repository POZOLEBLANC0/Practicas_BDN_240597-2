const express = require('express');
const { z } = require('zod');
const { query, withAuditContext } = require('../services/pg');
const { signToken, verifyPassword, hashPassword } = require('../utils/auth');
const { asyncHandler, ApiError } = require('../utils/http');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function normRole(r) {
  const v = String(r || '').toLowerCase();
  if (v === 'not_registered') return 'user_not_registered';
  return v;
}

const loginSchema = z.object({
  email: z.string().email().optional(),
  nick: z.string().min(1).optional(),
  password: z.string().min(1),
}).refine(d => d.email || d.nick, { message: 'email o nick requerido' });

router.post('/login', asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body);
  const { rows } = await query(
    `SELECT "ID","email","nick","password","status", COALESCE(role, 'common') as role FROM tb_users WHERE ${body.email ? '"email"=$1' : '"nick"=$1'} LIMIT 1`,
    [body.email || body.nick],
    req.clientApp
  );
  const user = rows[0];
  if (!user) throw new ApiError(401, 'Credenciales inválidas');
  if (user.status === false) throw new ApiError(403, 'Usuario inactivo');
  const ok = await verifyPassword(body.password, user.password);
  if (!ok) throw new ApiError(401, 'Credenciales inválidas');

  const role = normRole(user.role || 'common');
  const token = signToken({ sub: user.ID, rol: role, email: user.email, nick: user.nick });
  await withAuditContext({ requestId: req.requestId, actorId: user.ID, actorRole: role, clientApp: req.clientApp }, async (client) => {
    await client.query('UPDATE tb_users SET "last_login" = NOW() WHERE "ID"=$1', [user.ID]);
  }).catch(() => {});

  res.json({ token, user: { id: user.ID, email: user.email, nick: user.nick, role } });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT "ID","email","nick","creation_date","last_update","last_login","status", COALESCE(role,'common') as role FROM tb_users WHERE "ID"=$1`, [req.user.sub], req.clientApp);
  if (!rows[0]) throw new ApiError(404, 'Usuario no encontrado');
  res.json({ ...rows[0], role: normRole(rows[0].role) });
}));

const registerSchema = z.object({
  email: z.string().email(),
  nick: z.string().min(2).max(50),
  password: z.string().min(4).max(100),
<<<<<<< HEAD
  given_names: z.string().min(1).max(150).default('Nombre'),
  family_names: z.string().min(1).max(150).default('Apellido'),
  courtesy_title: z.string().max(20).optional().nullable(),
  birth_date: z.string().optional().nullable(),
  gender: z.enum(['Hombre','Mujer','Prefiero no decirlo']).optional(),
  country_code: z.string().max(2).optional().nullable(),
  phone: z.string().max(25).optional().nullable(),
=======
  role: z.enum(['buyer','common']).optional(),
  courtesy_title: z.string().max(20).optional(),
  first_name: z.string().min(1).max(150).optional(),
  last_name: z.string().min(1).max(150).optional(),
  phone: z.string().max(25).optional(),
  birth_date: z.string().date().optional(),
  gender: z.enum(['Hombre','Mujer','Prefiero no decirlo']).optional(),
  country_code: z.string().length(2).optional(),
}).superRefine((body, ctx) => {
  const hasPersonDetails = body.first_name !== undefined || body.last_name !== undefined ||
    body.courtesy_title !== undefined || body.phone !== undefined || body.birth_date !== undefined ||
    body.gender !== undefined || body.country_code !== undefined;
  if (hasPersonDetails && (!body.first_name || !body.last_name)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'first_name y last_name son requeridos para registrar la persona',
    });
  }
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
});

router.post('/register', asyncHandler(async (req, res) => {
  const body = registerSchema.parse(req.body);
  const hashed = await hashPassword(body.password);
<<<<<<< HEAD
  const ctx = { requestId: req.requestId, actorId: null, actorRole: 'user_not_registered', clientApp: req.clientApp };
  const result = await withAuditContext(ctx, async (client) => {
=======
  const ctx = { requestId: req.requestId, actorId: null, actorRole: 'not_registered' };
  const { user, person } = await withRequestContext(ctx, async (client) => {
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
    const exists = await client.query('SELECT "ID" FROM tb_users WHERE email=$1 OR nick=$2 LIMIT 1', [body.email, body.nick]);
    if (exists.rows[0]) throw new ApiError(409, 'Email o nick ya existe');
    const ins = await client.query(
      `INSERT INTO tb_users (email, nick, password, status, role) VALUES ($1,$2,$3,true,'common') RETURNING "ID","email","nick","creation_date","status",role`,
      [body.email, body.nick, hashed]
    );
<<<<<<< HEAD
    const user = ins.rows[0];
    const person = (await client.query(
      `INSERT INTO tb_people ("user_ID","courtesy_title","given_names","family_names","birth_date","gender","country_code","phone","status")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true) RETURNING *`,
      [user.ID, body.courtesy_title || null, body.given_names, body.family_names, body.birth_date || null, body.gender || 'Prefiero no decirlo', body.country_code || null, body.phone || null]
    )).rows[0];
    return { user, person };
  });
  const role = 'common';
  const token = signToken({ sub: result.user.ID, rol: role, email: result.user.email, nick: result.user.nick });
  res.status(201).json({ token, user: { id: result.user.ID, email: result.user.email, nick: result.user.nick, role }, person: result.person });
=======
    let person = null;
    if (body.first_name) {
      const personResult = await client.query(
        `INSERT INTO tb_people ("user_ID", courtesy_title, given_names, family_names, phone, birth_date, gender, country_code)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [ins.rows[0].ID, body.courtesy_title || null, body.first_name, body.last_name, body.phone || null, body.birth_date || null, body.gender || 'Prefiero no decirlo', body.country_code || null]
      );
      person = personResult.rows[0];
    }
    return { user: ins.rows[0], person };
  });
  const token = signToken({ sub: user.ID, rol: role, email: user.email, nick: user.nick });
  res.status(201).json({ token, user: { ...user, role }, ...(person ? { person } : {}) });
>>>>>>> 8eefd9bca841bca9133b9e7a8be2cbbea1b0642d
}));

module.exports = router;
