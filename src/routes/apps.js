// routes/apps.js — per-app history + key/value data.
// Every route is protected (JWT) and every query is scoped to
// BOTH the app (table name, from a fixed allow-list — never from the
// user) AND the logged-in user, so a user only ever sees their own rows.
const express = require('express');
const { APPS } = require('../db');
const { requireAuth } = require('../middleware/auth');

function appRoutes(db) {
  const router = express.Router();
  router.use(requireAuth);

  // Reject unknown app names before any table is touched.
  router.param('app', (req, res, next, app) => {
    if (!APPS.includes(app)) {
      return res.status(404).json({ ok: false, error: `Unknown app "${app}". Apps: ${APPS.join(', ')}` });
    }
    req.appName = app;
    next();
  });

  const row = (r) => ({
    id: r.id,
    title: r.title,
    type: r.type || null,
    result: r.result || null,
    data: r.data ? JSON.parse(r.data) : null,
    created_at: r.created_at,
  });

  // ---- History ----
  // GET /api/:app/history — newest first, max 200
  router.get('/:app/history', (req, res) => {
    const rows = db.prepare(
      `SELECT * FROM ${req.appName}_history WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 200`
    ).all(req.user.id);
    return res.json({ ok: true, app: req.appName, count: rows.length, history: rows.map(row) });
  });

  // POST /api/:app/history { title, type?, result?, data? }
  router.post('/:app/history', (req, res) => {
    const { title, type, result, data } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || title.length > 500) {
      return res.status(400).json({ ok: false, error: 'title (text, max 500 chars) is required.' });
    }
    // Never store SQL / code-like text as history (same guard as the apps).
    if (/create\s+table|insert\s+into|select\s+.*from|drop\s+table|supabase|public\./i.test(title)) {
      return res.status(400).json({ ok: false, error: 'SQL / code-like text is not saved as history.' });
    }
    if (data !== undefined) {
      let dataSize = 0;
      try { dataSize = JSON.stringify(data).length; } catch { dataSize = 0; }
      if (dataSize > 50000) {
        return res.status(400).json({ ok: false, error: 'data is too large (max 50 KB as JSON).' });
      }
    }
    const info = db.prepare(
      `INSERT INTO ${req.appName}_history (user_id, title, type, result, data) VALUES (?, ?, ?, ?, ?)`
    ).run(req.user.id, title.trim(), (type || '').slice(0, 100), (result || '').slice(0, 500),
      data === undefined ? null : JSON.stringify(data));

    const saved = db.prepare(`SELECT * FROM ${req.appName}_history WHERE id = ?`).get(info.lastInsertRowid);
    return res.status(201).json({ ok: true, entry: row(saved) });
  });

  // DELETE /api/:app/history/:id — one entry (only your own)
  router.delete('/:app/history/:id', (req, res) => {
    if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ ok: false, error: 'History id must be a number.' });
    }
    const info = db.prepare(`DELETE FROM ${req.appName}_history WHERE id = ? AND user_id = ?`)
      .run(req.params.id, req.user.id);
    if (info.changes === 0) return res.status(404).json({ ok: false, error: 'History entry not found.' });
    return res.json({ ok: true, deleted: true });
  });

  // DELETE /api/:app/history — clear all your history for this app
  router.delete('/:app/history', (req, res) => {
    const info = db.prepare(`DELETE FROM ${req.appName}_history WHERE user_id = ?`).run(req.user.id);
    return res.json({ ok: true, deleted: info.changes });
  });

  // ---- Key/value data (settings, drafts, vault, saved plans...) ----
  // GET /api/:app/data — all your keys for this app
  router.get('/:app/data', (req, res) => {
    const rows = db.prepare(`SELECT key, value, updated_at FROM ${req.appName}_data WHERE user_id = ? ORDER BY key`)
      .all(req.user.id);
    const data = {};
    for (const r of rows) { try { data[r.key] = JSON.parse(r.value); } catch { data[r.key] = r.value; } }
    return res.json({ ok: true, app: req.appName, data });
  });

  // GET /api/:app/data/:key — one key
  router.get('/:app/data/:key', (req, res) => {
    if (req.params.key.length > 200) {
      return res.status(400).json({ ok: false, error: 'Key is too long (max 200 chars).' });
    }
    const r = db.prepare(`SELECT value FROM ${req.appName}_data WHERE user_id = ? AND key = ?`)
      .get(req.user.id, req.params.key);
    if (!r) return res.status(404).json({ ok: false, error: 'Key not found.' });
    let value; try { value = JSON.parse(r.value); } catch { value = r.value; }
    return res.json({ ok: true, key: req.params.key, value });
  });

  // POST /api/:app/data { key, value } — save / update one key
  router.post('/:app/data', (req, res) => {
    const { key, value } = req.body || {};
    if (typeof key !== 'string' || !key.trim() || key.length > 200) {
      return res.status(400).json({ ok: false, error: 'key (text, max 200 chars) is required.' });
    }
    if (value === undefined) return res.status(400).json({ ok: false, error: 'value is required.' });
    let valueSize = 0;
    try { valueSize = JSON.stringify(value).length; } catch { valueSize = 0; }
    if (valueSize > 100000) {
      return res.status(400).json({ ok: false, error: 'value is too large (max 100 KB as JSON).' });
    }
    db.prepare(
      `INSERT INTO ${req.appName}_data (user_id, key, value, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    ).run(req.user.id, key.trim(), JSON.stringify(value));
    return res.json({ ok: true, key: key.trim(), value });
  });

  // DELETE /api/:app/data/:key — delete one key
  router.delete('/:app/data/:key', (req, res) => {
    const info = db.prepare(`DELETE FROM ${req.appName}_data WHERE user_id = ? AND key = ?`)
      .run(req.user.id, req.params.key);
    if (info.changes === 0) return res.status(404).json({ ok: false, error: 'Key not found.' });
    return res.json({ ok: true, deleted: true });
  });

  return router;
}

module.exports = { appRoutes };
