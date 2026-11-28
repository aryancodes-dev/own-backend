// server.js — entry point. Thin on purpose: all logic lives in
// src/db.js, src/middleware/auth.js and src/routes/*.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const { initDb, APPS } = require('./src/db');
const { authRoutes } = require('./src/routes/auth');
const { appRoutes } = require('./src/routes/apps');

const app = express();
const PORT = process.env.PORT || 3000;
const db = initDb();

app.use(express.json({ limit: '1mb' }));

// Malformed JSON must return JSON, not Express's default HTML error page.
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Request body is not valid JSON.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Request body is too large (max 1 MB).' });
  }
  next(err);
});

// Basic security headers (no dependency). CORS stays wildcard '*' on
// purpose: the 7 apps run on GitHub Pages (different origins, and the
// user may also open them from a custom domain), so a fixed allow-list
// would break them. Auth still protects every /api route — CORS alone
// never grants access.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Small CORS for the GitHub Pages apps (they run on another origin).
// The apps call this server from the browser, so it must allow them.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Beautiful status dashboard (separate files: public/index.html + style.css + app.js)
app.use(express.static(path.join(__dirname, 'public')));

// Health check — Render and the apps use this to see if the server is awake.
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    status: 'alive',
    version: '1.1.0',
    uptime: Math.floor(process.uptime()),
    apps: APPS,
    time: new Date().toISOString(),
  });
});

// Auth + per-app data routes
app.use('/api/auth', authRoutes(db));
app.use('/api', appRoutes(db));

// 404 for unknown API routes (keeps the JSON shape consistent)
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Unknown API route.' }));

app.listen(PORT, () => {
  console.log(`\n  Aryan's Own Backend is running`);
  console.log(`  → http://localhost:${PORT}/`);
  console.log(`  → Health: http://localhost:${PORT}/api/health`);
  console.log(`  → Apps: ${APPS.join(', ')}`);
  console.log(`  → Database: ${process.env.DB_PATH || './data/app.db'} (SQLite, single file)\n`);
});
