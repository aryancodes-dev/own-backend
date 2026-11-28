// db.js — SQLite database (built-in node:sqlite, no native build needed).
// One database file, one shared users table (one login works in all 7 apps),
// and per-app tables so data from one app can NEVER mix with another:
//
//   <app>_history  — one row per history entry (title, type, result, data)
//   <app>_data     — one row per saved key/value (settings, drafts, vault...)
//
// Apps served by this backend:
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const APPS = [
  'formready',
  'fixmyscreen',
  'applyright',
  'scamlens',
  'lifeadmin',
  'findit',
  'oneclickfix',
];

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db');

function initDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // One account for all 7 apps.
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_active TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);

  // Dev OTP codes (email login). Codes expire after 10 minutes.
  // HONEST LIMIT: this is NOT a real SMS. The code is printed in the
  // server console only. No SMS is ever sent. See README.md.
  db.exec(`
    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
  `);

  // Per-app tables — data is isolated by app AND by user.
  for (const app of APPS) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ${app}_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        type TEXT,
        result TEXT,
        data TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_${app}_history_user
        ON ${app}_history(user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS ${app}_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        key TEXT NOT NULL,
        value TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, key)
      );
      CREATE INDEX IF NOT EXISTS idx_${app}_data_user
        ON ${app}_data(user_id, key);
    `);
  }

  return db;
}

module.exports = { APPS, initDb };
