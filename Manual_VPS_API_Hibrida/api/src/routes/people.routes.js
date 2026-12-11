const express = require('express');
const { z } = require('zod');
const { withRequestContext } = require('../services/pg');
const { asyncHandler } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const createPersonSchema = z.object({
  user_id: z.coerce.number().int().positive(),
  first_name: z.string().min(1).max(150),
  last_name: z.string().min(1).max(150),
  phone: z.string().max(25).optional(),
  birth_date: z.string().date().optional(),
  gender: z.enum(['Hombre','Mujer','Prefiero no decirlo']).optional(),
});

router.post('/', requireAuth, requireRole('superadmin', 'admin', 'buyer'), asyncHandler(async (req, res) => {
  const body = createPersonSchema.parse(req.body);
  const ctx = { requestId: req.requestId, actorId: req.user.sub, actorRole: req.user.role };
  const { rows } = await withRequestContext(ctx, (client) => client.query(
    `INSERT INTO public.tb_people ("user_ID", given_names, family_names, phone, birth_date, gender)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [body.user_id, body.first_name, body.last_name, body.phone || null, body.birth_date || null, body.gender || 'Prefiero no decirlo']
  ));
  res.status(201).json({ status: 'ok', request_id: req.requestId, data: rows[0] });
}));

module.exports = router;
