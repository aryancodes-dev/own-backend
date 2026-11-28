// Aryan's Own Backend — dashboard logic (separate file, never inline).
// Pings /api/health, renders the 7 apps and the endpoint list.
const APPS = [
  { name: 'formready',   icon: '📝', desc: 'Form photo → right size, right format. Smart Fix, PDF, signature.' },
  { name: 'fixmyscreen', icon: '🔧', desc: 'Phone / screen problem? Diagnose it and get a guided fix.' },
  { name: 'applyright',  icon: '✅', desc: 'Check your application before you submit it. Readiness score.' },
  { name: 'scamlens',    icon: '🛡️', desc: 'Check a message, link, job or payment before you trust it.' },
  { name: 'lifeadmin',   icon: '🗂️', desc: 'Life paperwork, one place. Tasks, documents, deadlines.' },
  { name: 'findit',      icon: '🔍', desc: 'Find the right tool for any job — 65 verified tools, one search.' },
  { name: 'oneclickfix', icon: '⚡', desc: '25 everyday fixes in one click — PDF, image, text and more.' },
];

const ENDPOINTS = [
  ['GET',    '/api/health', 'Is the server awake?'],
  ['POST',   '/api/auth/signup', 'Create an account (email + password)'],
  ['POST',   '/api/auth/login', 'Log in, get a JWT token'],
  ['POST',   '/api/auth/otp/request', 'Dev OTP — printed in the server console'],
  ['POST',   '/api/auth/otp/verify', 'Log in with the OTP code'],
  ['GET',    '/api/auth/me', 'Who am I? (needs token)'],
  ['GET',    '/api/{app}/history', 'My history for one app'],
  ['POST',   '/api/{app}/history', 'Save a history entry'],
  ['DELETE', '/api/{app}/history/:id', 'Delete one history entry'],
  ['DELETE', '/api/{app}/history', 'Clear all history for one app'],
  ['GET',    '/api/{app}/data', 'All my saved data for one app'],
  ['POST',   '/api/{app}/data', 'Save one key (settings, drafts…)'],
  ['GET',    '/api/{app}/data/:key', 'Read one saved key'],
  ['DELETE', '/api/{app}/data/:key', 'Delete one saved key'],
];

const $ = (id) => document.getElementById(id);

function renderApps() {
  $('appsGrid').innerHTML = APPS.map((a, i) => `
    <div class="app-card" style="animation-delay:${0.1 + i * 0.06}s">
      <div class="icon">${a.icon}</div>
      <h3>${a.name}</h3>
      <p>${a.desc}</p>
    </div>`).join('');
}

function renderEndpoints() {
  $('endpoints').innerHTML = ENDPOINTS.map(([m, p, d]) => `
    <div class="ep"><span class="method">${m}</span><code>${p}</code><span>${d}</span></div>`).join('');
}

async function checkHealth() {
  const dot = $('pulseDot'), text = $('statusText'), sub = $('statusSub');
  dot.className = 'pulse';
  text.textContent = 'Checking server…';
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.ok) {
      dot.classList.add('ok');
      text.textContent = '● Server is LIVE';
      sub.textContent = `7 apps ready · ${new Date(data.time).toLocaleString()}`;
    } else {
      throw new Error('health not ok');
    }
  } catch (e) {
    dot.classList.add('bad');
    text.textContent = '● Server is not responding';
    sub.textContent = 'Check the server is running (npm start) and try Refresh.';
  }
}

$('refreshBtn').addEventListener('click', checkHealth);
renderApps();
renderEndpoints();
checkHealth();
