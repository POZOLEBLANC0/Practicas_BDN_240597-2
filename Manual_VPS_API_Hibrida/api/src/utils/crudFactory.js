const express = require('express');
const { z } = require('zod');
const { withRequestContext, query } = require('../services/pg');
const { ApiError, asyncHandler, parsePagination } = require('../utils/http');
const { requireAuth, requireRole } = require('../middleware/auth');

function qid(name) { return '"' + String(name).replace(/"/g,'""') + '"'; }

function buildWhere(filters, allowed) {
  const clauses = []; const params = [];
  for (const [k,v] of Object.entries(filters || {})) {
    if (!allowed.includes(k) || v === undefined || v === '') continue;
    params.push(v);
    clauses.push(`${qid(k)} = $${params.length}`);
  }
  return { where: clauses.length ? 'WHERE ' + clauses.join(' AND ') : '', params };
}

function makeCrudRouter(cfg) {
  // cfg: { table, idCol='ID', columns, writableCols, readRoles, writeRoles, deleteRoles, readOnly, softDeleteCol? }
  const r = express.Router();
  const table = cfg.table;
  const idCol = cfg.idCol || 'ID';
  const cols = cfg.columns;
  const writable = cfg.writableCols || cols.filter(c => c !== idCol);
  const readRoles = cfg.readRoles || ['superadmin','admin','seller','buyer','support','common','common_user','user_not_registered','not_registered'];
  const writeRoles = cfg.writeRoles || ['superadmin','admin'];
  const deleteRoles = cfg.deleteRoles || ['superadmin','admin'];
  const readOnly = !!cfg.readOnly;

  // LIST
  r.get('/', asyncHandler(async (req, res) => {
    if (!readRoles.includes(req.user?.role || 'user_not_registered')) throw new ApiError(403,'No tienes permisos para esta acción');
    const { page, limit, offset } = parsePagination(req);
    const filterKeys = cols.filter(c => req.query[c] !== undefined);
    const filters = {};
    for (const k of filterKeys) filters[k] = req.query[k];
    const { where, params } = buildWhere(filters, cols);
    const count = await query(`SELECT COUNT(*)::int AS total FROM ${qid(table)} ${where}`, params);
    const data = await query(`SELECT * FROM ${qid(table)} ${where} ORDER BY ${qid(idCol)} DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`, [...params, limit, offset]);
    res.json({ data: data.rows, page, limit, total: count.rows[0].total });
  }));

  // GET by id
  r.get('/:id', asyncHandler(async (req, res) => {
    if (!readRoles.includes(req.user?.role || 'user_not_registered')) throw new ApiError(403,'No tienes permisos para esta acción');
    const { rows } = await query(`SELECT * FROM ${qid(table)} WHERE ${qid(idCol)} = $1`, [req.params.id]);
    if (!rows[0]) throw new ApiError(404,'No encontrado');
    res.json(rows[0]);
  }));

  if (!readOnly) {
    // POST
    r.post('/', requireAuth, requireRole(writeRoles), asyncHandler(async (req, res) => {
      const body = req.body || {};
      const keys = Object.keys(body).filter(k => writable.includes(k));
      if (!keys.length) throw new ApiError(400,'No hay campos válidos para insertar');
      const vals = keys.map(k => body[k]);
      const colsSql = keys.map(qid).join(',');
      const ph = keys.map((_,i)=>`$${i+1}`).join(',');
      const ctx = { requestId: req.requestId, actorId: req.user?.sub ?? null, actorRole: req.user?.role || 'user_not_registered' };
      const row = await withRequestContext(ctx, async (client) => {
        const r = await client.query(`INSERT INTO ${qid(table)} (${colsSql}) VALUES (${ph}) RETURNING *`, vals);
        return r.rows[0];
      });
      res.status(201).json(row);
    }));

    // PATCH
    r.patch('/:id', requireAuth, requireRole(writeRoles), asyncHandler(async (req, res) => {
      const body = req.body || {};
      const keys = Object.keys(body).filter(k => writable.includes(k));
      if (!keys.length) throw new ApiError(400,'No hay campos válidos para actualizar');
      const sets = keys.map((k,i)=>`${qid(k)} = $${i+1}`);
      const vals = keys.map(k => body[k]);
      vals.push(req.params.id);
      const ctx = { requestId: req.requestId, actorId: req.user?.sub ?? null, actorRole: req.user?.role || 'user_not_registered' };
      const row = await withRequestContext(ctx, async (client) => {
        const r = await client.query(`UPDATE ${qid(table)} SET ${sets.join(', ')} WHERE ${qid(idCol)} = $${vals.length} RETURNING *`, vals);
        return r.rows[0];
      });
      if (!row) throw new ApiError(404,'No encontrado');
      res.json(row);
    }));

    // DELETE
    r.delete('/:id', requireAuth, requireRole(deleteRoles), asyncHandler(async (req, res) => {
      const ctx = { requestId: req.requestId, actorId: req.user?.sub ?? null, actorRole: req.user?.role || 'user_not_registered' };
      const row = await withRequestContext(ctx, async (client) => {
        const r = await client.query(`DELETE FROM ${qid(table)} WHERE ${qid(idCol)} = $1 RETURNING ${qid(idCol)}`, [req.params.id]);
        return r.rows[0];
      });
      if (!row) throw new ApiError(404,'No encontrado');
      res.status(204).send();
    }));
  }

  return r;
}

module.exports = { makeCrudRouter, qid };


