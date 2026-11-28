<div align="center">

# 🛠️ Aryan's Own Backend

### One small server for all 7 apps — no Supabase, no Firebase, no paid service.

![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?style=for-the-badge&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express)
![SQLite](https://img.shields.io/badge/SQLite-built--in-003B57?style=for-the-badge&logo=sqlite)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=for-the-badge&logo=jsonwebtokens)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)
![Cost](https://img.shields.io/badge/Cost-%E2%82%B90%20FREE-brightgreen?style=for-the-badge)

**Login, history & data — synced for every user, owned by you, running on your own server.**

[How to run](#-how-to-run-it-locally) · [Deploy free on Render](#-deploy-free-on-render) · [API endpoints](#-api-endpoints) · [Connect an app](#-connect-an-app-to-this-backend) · [Privacy](#-privacy)

</div>

---

## ✨ What is this?

Supabase's free plan allows **only 2 projects** — and Aryan already used both:

| # | Project | App |
|---|---------|-----|
| 1 | Pathfinder | `jfgnjsqgakweotbocujl` |
| 2 | StudySOS | `xouengqptjqqoztluvmk` |

**The limit is over.** So instead of a second Supabase account, a Firebase rebuild, or paying $25/month — this is **Aryan's own backend**, written from scratch, that serves the other 7 apps:

| App | What it does |
|-----|--------------|
| 📝 **FormReady** | Form photo → right size, right format. Smart Fix, PDF, signature. |
| 🔧 **FixMyScreen** | Phone / screen problem? Diagnose it and get a guided fix. |
| ✅ **ApplyRight** | Check your application before you submit it. Readiness score. |
| 🛡️ **ScamLens** | Check a message, link, job or payment before you trust it. |
| 🗂️ **LifeAdmin** | Life paperwork, one place. Tasks, documents, deadlines. |
| 🔍 **FindIt** | Find the right tool for any job — 65 verified tools, one search. |
| ⚡ **OneClickFix** | 25 everyday fixes in one click — PDF, image, text and more. |

One server. One database file. One login that works in **all 7 apps**.

---

## 🎯 Features

| Feature | How it works |
|---------|--------------|
| 🔐 **Email + password login** | Signup / login, passwords hashed with bcrypt, never stored in plain text |
| 📩 **Email OTP login** | 6-digit code, valid 10 minutes — **dev mode**: code is printed in the server console only, **no SMS is ever sent** (honest, see [limits](#️-honest-limits)) |
| 🎫 **JWT tokens** | Login gives a token, valid 30 days — the app sends it with every request |
| 👤 **One login, 7 apps** | Sign up once, use the same account in every app |
| 🔒 **Per-user isolation** | Every query is scoped to the logged-in user — a user can **only** see their own rows |
| 🧩 **Per-app tables** | Each app has its own `history` + `data` tables (`formready_history`, `scamlens_data`…) — data from one app can **never** mix with another |
| 📜 **History API** | Save / list / delete one / clear all — grouped Today / Yesterday / This week / Earlier in the apps |
| 💾 **Data API** | Save any key/value (settings, drafts, vault, saved plans) per app, per user |
| 🚫 **SQL guard** | SQL / code-like text is never saved as history — the same guard as in the apps |
| ❤️ **Health check** | `GET /api/health` — Render and the apps use it to see if the server is awake |
| 🎨 **Status dashboard** | A beautiful animated page at `/` — live status, the 7 apps, all endpoints |
| 🌍 **CORS ready** | The GitHub Pages apps (different origin) can call this server from the browser |

---

## 🧰 Tech stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Runtime | **Node.js 24** | Modern, fast, free |
| Web framework | **Express 4** | Simple, battle-tested |
| Database | **SQLite** (`node:sqlite`, built into Node) | One single file — **no external database to install, pay for, or configure** |
| Passwords | **bcrypt** (`bcryptjs`) | Industry-standard hashing, pure JS — no native build |
| Login tokens | **JWT** (`jsonwebtoken`) | Stateless, 30-day tokens |
| Config | **dotenv** (`.env`) | Secrets live in `.env`, never in code, never in GitHub |
| Deploy | **Render** (free tier) | One-click deploy with `render.yaml` |

---

## 📁 File structure

Every file has **one job** — nothing is stuffed into one giant file:

```
own-backend/
├── server.js                 ← Entry point only: loads config, mounts routes, starts listening
├── package.json              ← Dependencies + npm scripts (start / test)
├── render.yaml               ← One-click Render deploy (free Web Service)
├── .env.example              ← Copy to .env and fill in your own secrets
├── .gitignore                ← Never commit .env, the database, or node_modules
├── README.md                 ← This file
│
├── src/
│   ├── db.js                 ← SQLite setup: creates users, otp_codes,
│   │                           and per-app <app>_history + <app>_data tables
│   ├── middleware/
│   │   ├── auth.js           ← JWT check (requireAuth) + bcrypt hash/check + signToken
│   │   └── rateLimit.js      ← In-memory rate limiter for signup / login / OTP (429 when exceeded)
│   └── routes/
│       ├── auth.js           ← POST signup / login / otp/request / otp/verify, GET /me
│       └── apps.js           ← GET/POST/DELETE /api/:app/history and /api/:app/data
│
├── public/                   ← Beautiful animated status dashboard (separate files!)
│   ├── index.html            ← Dashboard page (structure only)
│   ├── style.css             ← All styling + floating orbs + animations
│   └── app.js                ← Dashboard logic: pings /api/health, renders apps + endpoints
│
└── scripts/
    └── test.js               ← End-to-end test: signup, login, history, data, isolation, OTP
```

---

## 🚀 How to run it locally

### 1. Install Node.js

You need **Node.js 22.5 or newer** (24 is best). Check yours:

```bash
node --version
```

### 2. Install the dependencies

```bash
cd own-backend
npm install
```

### 3. Create your `.env` file

```bash
cp .env.example .env
```

Then open `.env` and set a **long random `JWT_SECRET`** — generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> If you skip this, the server still runs — but it creates a random secret
> every time it starts, and **every user is logged out on restart**.

### 4. Start the server

```bash
npm start
```

You will see:

```
Aryan's Own Backend is running
→ http://localhost:3000/
→ Health: http://localhost:3000/api/health
→ Apps: formready, fixmyscreen, applyright, scamlens, lifeadmin, findit, oneclickfix
→ Database: ./data/app.db (SQLite, single file)
```

Open **http://localhost:3000/** — the beautiful dashboard shows the live status.

### 5. Test it

In a second terminal (server still running):

```bash
npm test
```

That runs `scripts/test.js` — signup, login, wrong password, history save/list/delete, SQL guard, data save/read/delete, **per-user isolation** (user 2 cannot see user 1's history), and OTP request/verify. It prints ✅ / ❌ for each check.

> Tip: to test without touching your real data, run the server on a test database:
> `DB_PATH=./data/test.db PORT=3100 npm start`, then `BASE_URL=http://localhost:3100 npm test`

---

## ☁️ Deploy FREE on Render

No credit card needed. Render's free tier is enough to start.

| Step | What to do |
|------|-----------|
| 1 | **Push this folder to GitHub** — create a repo called `own-backend`, upload all files **except** `.env` and `data/` (they are in `.gitignore`). The `own-backend.zip` is flat: unzipping it gives `server.js` etc. at the root, not inside a subfolder. Upload the unzipped files, never the `.zip` itself. |
| 2 | Go to **https://dashboard.render.com** → **New +** → **Web Service** |
| 3 | Connect your GitHub account and pick the `own-backend` repo — Render reads `render.yaml` and fills everything in |
| 4 | Click **Environment** (left menu) → **Add Environment Variable**: `JWT_SECRET` = your long random secret from step 3 above |
| 5 | Click **Create Web Service** — wait 2–3 minutes for the first build |
| 6 | Copy your URL — it looks like `https://aryan-own-backend.onrender.com` |
| 7 | Open `https://aryan-own-backend.onrender.com/api/health` — you should see `{"ok":true,"status":"alive",...}` |

> ⚠️ **Free Render sleeps after ~15 minutes of no use.** The first request after that takes about **30–60 seconds** to wake the server up. That is normal on the free tier — the app should show a "waking up…" message and retry, not an error.

---

## 🔌 API endpoints

Base URL: `http://localhost:3000` locally, or your Render URL in production.
All `/api/:app/...` routes need `Authorization: Bearer <token>`.

### Health

| Method | Endpoint | What it does |
|--------|----------|--------------|
| GET | `/api/health` | `{"ok":true,"status":"alive","version":"1.1.0","uptime":123,"apps":[...]}` |

### Auth — `/api/auth`

| Method | Endpoint | Body | Returns |
|--------|----------|------|---------|
| POST | `/api/auth/signup` | `{ email, password, name? }` | `201` + `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }` | `200` + `{ token, user }` |
| POST | `/api/auth/otp/request` | `{ email }` | `200` + `{ ok:true, message }` — code is printed in the **server console** |
| POST | `/api/auth/otp/verify` | `{ email, otp }` | `200` + `{ token, user }` (creates the account if new) |
| GET | `/api/auth/me` | — (needs token) | `{ user }` |

### Per-app history — `/api/{app}/history`

`{app}` is one of: `formready`, `fixmyscreen`, `applyright`, `scamlens`, `lifeadmin`, `findit`, `oneclickfix`.

| Method | Endpoint | Body | Returns |
|--------|----------|------|---------|
| GET | `/api/{app}/history` | — | Newest first, max 200 entries |
| POST | `/api/{app}/history` | `{ title, type?, result?, data? }` | `201` + the saved entry |
| DELETE | `/api/{app}/history/:id` | — | Deletes **your** entry only |
| DELETE | `/api/{app}/history` | — | Clears **all your** history for that app |

### Per-app data — `/api/{app}/data`

| Method | Endpoint | Body | Returns |
|--------|----------|------|---------|
| GET | `/api/{app}/data` | — | All your saved keys for that app |
| GET | `/api/{app}/data/:key` | — | One saved key |
| POST | `/api/{app}/data` | `{ key, value }` | Saves / updates one key |
| DELETE | `/api/{app}/data/:key` | — | Deletes one key |

---

## 🧪 Test with curl

```bash
# 1. Is the server alive?
curl http://localhost:3000/api/health

# 2. Sign up (copy the token from the reply)
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"aryan@example.com","password":"testpass123","name":"Aryan"}'

# 3. Save a history entry (replace TOKEN with your token)
curl -X POST http://localhost:3000/api/formready/history \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title":"Photo fixed to passport size","type":"photo","result":"OK"}'

# 4. Read it back
curl http://localhost:3000/api/formready/history \
  -H "Authorization: Bearer TOKEN"

# 5. Save a setting
curl -X POST http://localhost:3000/api/scamlens/data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"key":"theme","value":"dark"}'
```

---

## 🔗 Connect an app to this backend

The 7 apps do **not** need code changes yet — they only need one setting:

1. Deploy this backend on Render (above) and copy the URL.
2. In the app, open **Settings → Developer Only**.
3. Paste the URL as the **API Base URL** — e.g. `https://aryan-own-backend.onrender.com`.
4. Sign up once inside the app — the same login then works in all 7 apps.

> OneClickFix already uses this backend's API Base URL (updated 27 Nov 2026); the other 6 apps are being updated the same way. All 7 apps connect the same way — Settings → Developer Only — no code change is needed in any app.

---

## 🔒 Privacy

| Rule | Detail |
|------|--------|
| **Your data is yours** | The database file lives on **your** server. No third party (not Supabase, not Firebase, nobody) ever sees it. |
| **Passwords are hashed** | bcrypt, one-way — even the server owner cannot read a user's password. |
| **Tokens expire** | JWT tokens last 30 days, then the user logs in again. |
| **Per-user isolation** | Every history/data query includes `user_id = <logged-in user>` — a user can never read another user's rows. |
| **No tracking** | No analytics, no ads, no third-party calls from the server. |
| **Secrets stay secret** | `.env` is in `.gitignore` — it is **never** committed to GitHub. Set `JWT_SECRET` in Render → Environment instead. |
| **Backups** | The whole database is one file: `data/app.db`. Copy that file and you have a full backup. |

## 🛡️ Security (v1.1.0)

| Protection | How it works |
|------------|--------------|
| **Rate limiting** | Signup / login: 30 attempts per 15 minutes per IP. OTP request / verify: 10 per 15 minutes per IP. Over the limit returns `429` with a `Retry-After` header. In-memory only — counters reset on restart. |
| **JWT sentinel never signs** | If `JWT_SECRET` is missing or is still the placeholder `change-me-to-a-long-random-secret`, the server generates a random 32-byte secret for that run only and warns loudly — that secret is never used to sign tokens after a restart, so set a real one in Render. Tokens expire in 30 days. |
| **Passwords hashed** | bcrypt, 10 rounds, never stored in plain text. Passwords must be 6–128 characters. |
| **Input validation** | Email must look like an email; OTP must be exactly 6 digits; history titles max 500 chars, data payloads max 50 KB (history) / 100 KB (data); history ids must be numbers; keys max 200 chars. Oversized or malformed JSON is rejected with a JSON error, not an HTML page. |
| **Per-user isolation** | Every history/data query includes `user_id = <logged-in user>` — a user can never read another user's rows. |
| **Unknown apps rejected** | Any app name not in the fixed 7-app allow-list returns `404` before any table is touched. |
| **CORS is wildcard on purpose** | `Access-Control-Allow-Origin: *` — the 7 apps run on GitHub Pages (different origins), so a fixed allow-list would break them. CORS alone never grants access: every `/api` route still needs a valid JWT. |
| **Security headers** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`. |

---

## ⚠️ Honest limits

| Limit | What it means |
|-------|--------------|
| **OTP is dev-only** | The OTP code is printed in the server console — **no SMS is ever sent**. Real SMS needs a paid SMS service (Twilio / MSG91). Until then, OTP login is for testing, and email + password is the real login. |
| **Free Render sleeps** | After ~15 minutes idle, the first request takes 30–60 seconds to wake up. |
| **Free Render has no permanent disk** | On the free tier, `data/app.db` is **lost when the service restarts or redeploys**. Fine for starting — but take a backup copy of `app.db` regularly, and move to Postgres (Render free Postgres, or Supabase Postgres) when the apps get many users. |
| **SQLite is single-file** | Perfect for hundreds of users. If an app ever gets thousands of users at once, move the same tables to Postgres — the API stays the same. |
| **One server, one region** | The free server runs in one place — users far away may see a small delay. |

---

## 🤝 Contributing

This is Aryan's personal backend, but improvements are welcome:

1. Fork the repo, create a branch, make your change.
2. Run `npm test` — all checks must pass.
3. Open a pull request and describe what changed and why.

Please keep the rules: **no fake data, no hardcoded secrets, per-user isolation always on.**

---

<div align="center">

### Made with ❤️ by **Aryan Kumar Shah**

**Aspiring Software Developer** · BCA, MAKAUT · Kolkata, India

🌐 [Portfolio](https://aryancodes-dev.github.io/) · 💻 [GitHub](https://github.com/aryancodes-dev) · 📸 [Instagram](https://www.instagram.com/aryancodes_dev) · ▶️ [YouTube](https://www.youtube.com/@aryancodes_dev)

*One backend. Seven apps. Zero rupees. Yours, forever.*

</div>
