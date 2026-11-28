// rateLimit.js — tiny in-memory rate limiter, no dependency.
// Protects the auth routes (signup / login / OTP) from password-guessing
// and OTP-spam abuse. Per IP address, fixed window, 429 when exceeded.
// This is NOT a replacement for a real WAF on a huge service — it is
// enough for 7 small apps on one free Render server. Limits are generous
// so a normal user on a shared Wi-Fi / mobile IP never hits them by
// accident. Counters live only in memory and reset on restart.
function makeLimiter({ windowMs, max, message }) {
  const hits = new Map(); // ip -> { count, resetAt }
  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    let entry = hits.get(ip);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        ok: false,
        error: message || 'Too many requests. Please wait a minute and try again.',
      });
    }
    next();
  };
}

// Auth routes: 30 attempts per 15 minutes per IP (signup + login + OTP
// share one bucket per route group below — each limiter below is separate,
// so a user gets 30 logins AND 30 signups AND 10 OTP requests per window).
const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many login/signup attempts. Please wait 15 minutes and try again.',
});
const otpLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many OTP requests. Please wait 15 minutes and try again.',
});

module.exports = { makeLimiter, authLimiter, otpLimiter };
