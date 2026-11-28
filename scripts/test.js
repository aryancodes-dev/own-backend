// scripts/test.js — end-to-end test against a running server.
// Usage:  npm start            (in one terminal)
//         BASE_URL=http://localhost:3000 npm test
// Exits 0 when every check passes, 1 otherwise. No test data is left
// behind in the real database only if you run it against a test DB:
//   DB_PATH=./data/test.db PORT=3100 npm start   (then run this test)
const BASE = process.env.BASE_URL || 'http://localhost:3000';

let passed = 0;
let failed = 0;
function check(name, ok, extra) {
  if (ok) { passed++; console.log(`  ✅ ${name}`); }
  else { failed++; console.log(`  ❌ ${name}${extra ? ' — ' + extra : ''}`); }
}

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {};
  try { json = await res.json(); } catch { /* ignore */ }
  return { status: res.status, json };
}

(async () => {
  console.log(`\nTesting ${BASE}\n`);
  const email = `test-${Date.now()}@example.com`;
  const password = 'testpass123';

  // 1. Health
  let r = await call('GET', '/api/health');
  check('GET /api/health returns ok:true', r.status === 200 && r.json.ok === true, JSON.stringify(r.json));
  check('Health lists all 7 apps', Array.isArray(r.json.apps) && r.json.apps.length === 7);

  // 2. Signup + login
  r = await call('POST', '/api/auth/signup', { email, password, name: 'Test User' });
  check('POST /api/auth/signup creates account', r.status === 201 && !!r.json.token, JSON.stringify(r.json));
  const token = r.json.token;
  r = await call('POST', '/api/auth/login', { email, password });
  check('POST /api/auth/login works', r.status === 200 && !!r.json.token, JSON.stringify(r.json));
  r = await call('POST', '/api/auth/login', { email, password: 'wrongpass' });
  check('Wrong password is rejected (401)', r.status === 401);
  r = await call('GET', '/api/auth/me', undefined, token);
  check('GET /api/auth/me returns my account', r.status === 200 && r.json.user.email === email);

  // 3. History — save, list, delete, clear (formready)
  r = await call('POST', '/api/formready/history', { title: 'Test photo fix', type: 'photo', result: 'OK' }, token);
  check('POST /api/formready/history saves', r.status === 201 && r.json.entry && r.json.entry.title === 'Test photo fix', JSON.stringify(r.json));
  const entryId = r.json.entry && r.json.entry.id;
  r = await call('GET', '/api/formready/history', undefined, token);
  check('GET /api/formready/history lists my entry', r.status === 200 && r.json.history.some((h) => h.id === entryId));
  r = await call('POST', '/api/formready/history', { title: 'create table users (id int);' }, token);
  check('SQL-like history title is refused (400)', r.status === 400);
  r = await call('GET', '/api/formready/history');
  check('History without a token is rejected (401)', r.status === 401);
  r = await call('GET', '/api/unknownapp/history', undefined, token);
  check('Unknown app is rejected (404)', r.status === 404);
  if (entryId) {
    r = await call('DELETE', `/api/formready/history/${entryId}`, undefined, token);
    check('DELETE one history entry works', r.status === 200 && r.json.deleted === true);
  }

  // 4. Data — save, read, delete (scamlens)
  r = await call('POST', '/api/scamlens/data', { key: 'theme', value: 'dark' }, token);
  check('POST /api/scamlens/data saves a key', r.status === 200 && r.json.value === 'dark', JSON.stringify(r.json));
  r = await call('GET', '/api/scamlens/data/theme', undefined, token);
  check('GET /api/scamlens/data/theme reads it back', r.status === 200 && r.json.value === 'dark');
  r = await call('GET', '/api/scamlens/data', undefined, token);
  check('GET /api/scamlens/data lists keys', r.status === 200 && r.json.data.theme === 'dark');
  r = await call('DELETE', '/api/scamlens/data/theme', undefined, token);
  check('DELETE /api/scamlens/data/theme works', r.status === 200 && r.json.deleted === true);

  // 5. Per-user isolation — a second user must NOT see the first user's data
  const email2 = `test2-${Date.now()}@example.com`;
  r = await call('POST', '/api/auth/signup', { email: email2, password: 'testpass123' });
  const token2 = r.json.token;
  await call('POST', '/api/findit/history', { title: 'My private search' }, token);
  r = await call('GET', '/api/findit/history', undefined, token2);
  check('User 2 cannot see user 1 history', r.status === 200 && !r.json.history.some((h) => h.title === 'My private search'));

  // 6. OTP (dev) — request + verify. Only testable when DEV_OTP_VISIBLE=true,
  // because the code is returned in the response only then.
  const email3 = `otp2-${Date.now()}@example.com`;
  const rr = await call('POST', '/api/auth/otp/request', { email: email3 });
  check('POST /api/auth/otp/request works', rr.status === 200 && rr.json.ok === true, JSON.stringify(rr.json));
  if (rr.json.dev_otp) {
    const vv = await call('POST', '/api/auth/otp/verify', { email: email3, otp: rr.json.dev_otp });
    check('POST /api/auth/otp/verify logs in with the OTP', vv.status === 200 && !!vv.json.token, JSON.stringify(vv.json));
    const bad = await call('POST', '/api/auth/otp/verify', { email: email3, otp: '000000' });
    check('Wrong OTP is rejected (401)', bad.status === 401);
  } else {
    console.log('  (DEV_OTP_VISIBLE is off — OTP verify not tested from here; check the server console for the code.)');
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('Test crashed:', e); process.exit(1); });
