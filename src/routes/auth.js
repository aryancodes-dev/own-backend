// routes/auth.js — signup, login, email OTP (dev), and /me.
// OTP honesty: this is a DEV otp. The code is printed in the server
// console only — no SMS is ever sent. When DEV_OTP_VISIBLE=true
// (local testing only) it is also returned in the API response.
const express = require('express');
const crypto = require('crypto');
const { hashPassword, checkPassword, signToken, requireAuth } = require('../middleware/auth');
const { authLimiter, otpLimiter } = require('../middleware/rateLimit');

function authRoutes(db) {
  const router = express.Router();
  const DEV_OTP_VISIBLE = process.env.DEV_OTP_VISIBLE === 'true';
  const isEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name || null, created_at: u.created_at });

  // POST /api/auth/signup  { email, password, name? }
  router.post('/signup', authLimiter, (req, res) => {
    const { email, password, name } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ ok: false, error: 'A valid email is required.' });
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ ok: false, error: 'Password must be 6–128 characters.' });
    }
    if (name !== undefined && (typeof name !== 'string' || name.length > 100)) {
      return res.status(400).json({ ok: false, error: 'Name must be text, max 100 characters.' });
    }
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
    const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
      .run(email.toLowerCase(), hashPassword(password), (name || '').slice(0, 100));
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({ ok: true, token: signToken(user), user: publicUser(user) });
  });

  // POST /api/auth/login  { email, password }
  router.post('/login', authLimiter, (req, res) => {
    const { email, password } = req.body || {};
    if (!isEmail(email) || typeof password !== 'string' || password.length > 128) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user || !checkPassword(password, user.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Wrong email or password.' });
    }
    db.prepare("UPDATE users SET last_active = datetime('now') WHERE id = ?").run(user.id);
    return res.json({ ok: true, token: signToken(user), user: publicUser(user) });
  });

  // POST /api/auth/otp/request  { email } — dev OTP, logged to console.
  router.post('/otp/request', otpLimiter, (req, res) => {
    const { email } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ ok: false, error: 'A valid email is required.' });
    const code = String(crypto.randomInt(100000, 999999));
    db.prepare('DELETE FROM otp_codes WHERE email = ?').run(email.toLowerCase());
    db.prepare("INSERT INTO otp_codes (email, code, expires_at) VALUES (?, ?, datetime('now', '+10 minutes'))")
      .run(email.toLowerCase(), code);
    console.log(`[otp] DEV OTP for ${email.toLowerCase()}: ${code} (valid 10 minutes — printed in server console only, no SMS sent)`);
    const out = { ok: true, message: 'OTP generated. Check the server console for the code (dev mode — no SMS is sent).' };
    if (DEV_OTP_VISIBLE) out.dev_otp = code; // local testing only, never in production
    return res.json(out);
  });

  // POST /api/auth/otp/verify  { email, otp } — logs in, creating the account if new.
  router.post('/otp/verify', otpLimiter, (req, res) => {
    const { email, otp } = req.body || {};
    if (!isEmail(email) || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ ok: false, error: 'Email and a 6-digit OTP are required.' });
    }
    const row = db.prepare(
      "SELECT * FROM otp_codes WHERE email = ? AND code = ? AND used = 0 AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1"
    ).get(email.toLowerCase(), otp);
    if (!row) return res.status(401).json({ ok: false, error: 'Wrong or expired OTP.' });
    db.prepare('UPDATE otp_codes SET used = 1 WHERE id = ?').run(row.id);
    let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
      const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, NULL, ?)')
        .run(email.toLowerCase(), '');
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
    } else {
      db.prepare("UPDATE users SET last_active = datetime('now') WHERE id = ?").run(user.id);
    }
    return res.json({ ok: true, token: signToken(user), user: publicUser(user), note: 'OTP accounts have no password — set one via signup if you want password login.' });
  });

  // GET /api/auth/me — who am I (needs token)
  router.get('/me', requireAuth, (req, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
    return res.json({ ok: true, user: publicUser(user) });
  });

  return router;
}

module.exports = { authRoutes };
