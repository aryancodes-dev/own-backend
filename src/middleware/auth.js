// auth.js — JWT auth middleware + password helpers.
// Passwords are hashed with bcrypt (bcryptjs, pure JS — same algorithm,
// no native build). No secret is hardcoded: JWT_SECRET comes from .env.
// If it is missing, the server generates a random one at startup and
// warns loudly — tokens then stop working after a restart, which is
// safe but annoying, so set a real JWT_SECRET in production.
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

let JWT_SECRET = process.env.JWT_SECRET || '';
let ephemeralSecret = false;
if (!JWT_SECRET || JWT_SECRET === 'change-me-to-a-long-random-secret') {
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
  ephemeralSecret = true;
  console.warn(
    '[auth] WARNING: no real JWT_SECRET set — using a random one for this run only.\n' +
      '[auth] Set JWT_SECRET in .env (or in Render > Environment) so users stay logged in after a restart.'
  );
}

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function checkPassword(password, hash) {
  if (!hash) return false;
  return bcrypt.compareSync(password, hash);
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

// Express middleware: requires "Authorization: Bearer <token>".
// On success sets req.user = { id, email }. On failure returns 401.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Login required. Send Authorization: Bearer <token>.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ ok: false, error: 'Invalid or expired token. Please log in again.' });
  }
}

module.exports = { hashPassword, checkPassword, signToken, requireAuth, ephemeralSecret };
