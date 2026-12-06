/**
 * Uzhavar Choice — Field Tracker Backend Server (Node.js + JSON file DB)
 * Zero external dependencies. Serves static files and handles POST /api.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.resolve(__dirname, '..');
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? os.tmpdir() : path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, IS_VERCEL ? 'uzhavarchoice-db.json' : 'db.json');

const CONFIG = {
  APP_NAME: 'Uzhavar Choice',
  ADMIN_EMAIL: 'uzhavarchoice@gmail.com',
  ADMIN_NAME: 'Uzhavar Choice Admin',
  // Salted SHA-256 hash of initial admin password (never stored in plain text)
  ADMIN_HASH: 'uc2026:57feec7655709011c7c2b0932f681cc279bd2b94f3e729710f0e1f069281dced',
  SESSION_DAYS: 7,
  INVITE_HOURS: 72,
  RESET_HOURS: 2,
  MAX_FAILED_LOGINS: 5,
  LOCK_MINUTES: 15,
};

const NEEDS = ['seed', 'pesticide', 'fertilizer', 'drip', 'machinery', 'nursery', 'sprayer'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const BLOCKED_PREFIXES = ['/data/', '/apps-script/', '/docs/', '/.git/', '/api/', '/lib/'];
const BLOCKED_FILES = new Set(['/server.js', '/package.json', '/TODO.md', '/render.yaml', '/vercel.json']);

/* ============================ DATABASE (JSON) ============================ */

function nowIso() {
  return new Date().toISOString();
}

function uid(prefix) {
  return prefix + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function randomToken() {
  return crypto.randomBytes(24).toString('hex');
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function hashPassword(password, salt) {
  return salt + ':' + sha256(salt + password);
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const idx = storedHash.indexOf(':');
  const salt = storedHash.slice(0, idx);
  const expected = Buffer.from(hashPassword(password, salt), 'utf8');
  const actual = Buffer.from(storedHash, 'utf8');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_KV = Boolean(KV_URL && KV_TOKEN);
const KV_KEY = 'uzhavarchoice_db';

function initialDb() {
  return {
    users: [{
      id: 'ADM-0',
      name: CONFIG.ADMIN_NAME,
      email: CONFIG.ADMIN_EMAIL,
      phone: '',
      role: 'admin',
      status: 'active',
      passwordHash: CONFIG.ADMIN_HASH,
      createdAt: nowIso(),
      invitedAt: '',
      activatedAt: nowIso(),
      lastLogin: '',
    }],
    tokens: [],
    sessions: [],
    records: [],
  };
}

function ensureLocalDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(initialDb(), null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }
}

async function readDb() {
  if (HAS_KV) {
    const res = await fetch(`${KV_URL}/get/${KV_KEY}`, {
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
    });
    if (!res.ok) throw new Error('KV read failed: ' + res.status);
    const j = await res.json();
    if (!j.result) {
      const init = initialDb();
      await writeDb(init);
      return init;
    }
    return typeof j.result === 'string' ? JSON.parse(j.result) : j.result;
  }
  ensureLocalDb();
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeDb(db) {
  if (HAS_KV) {
    const res = await fetch(`${KV_URL}/set/${KV_KEY}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${KV_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(JSON.stringify(db)),
    });
    if (!res.ok) throw new Error('KV write failed: ' + res.status);
    return;
  }
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

/* ============================= AUTH & ROUTES ============================= */

class AppError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code || 'ERR';
  }
}

const failedAttempts = new Map();

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    role: u.role,
    status: u.status,
    createdAt: u.createdAt || '',
    lastLogin: u.lastLogin || '',
  };
}

function normEmail(v) {
  return String(v || '').trim().toLowerCase();
}

const SESSION_SECRET = process.env.SESSION_SECRET || sha256(CONFIG.ADMIN_HASH + '|uc-session-v1');

function signSessionToken(user) {
  const payload = Buffer.from(JSON.stringify({
    uid: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + CONFIG.SESSION_DAYS * 864e5,
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = Buffer.from(crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url'), 'utf8');
  const actual = Buffer.from(sig, 'utf8');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.uid || !data.exp || Number(data.exp) < Date.now()) return null;
    return data;
  } catch (e) {
    return null;
  }
}

function requireUser(db, token, role) {
  if (!token) throw new AppError('Please sign in again.', 'AUTH');
  const now = Date.now();
  let userId = '';
  if (token.includes('.')) {
    const signed = verifySessionToken(token);
    if (!signed) throw new AppError('Your session has expired. Please sign in again.', 'AUTH');
    if (Array.isArray(db.revokedTokens) && db.revokedTokens.includes(token)) {
      throw new AppError('Your session has expired. Please sign in again.', 'AUTH');
    }
    userId = signed.uid;
  } else {
    const session = db.sessions.find(s => s.token === token);
    if (!session || new Date(session.expiresAt).getTime() < now) {
      throw new AppError('Your session has expired. Please sign in again.', 'AUTH');
    }
    userId = session.userId;
  }
  const user = db.users.find(u => u.id === userId);
  if (!user || user.status === 'disabled') {
    throw new AppError('Your account is not active.', 'AUTH');
  }
  if (role && user.role !== role) {
    throw new AppError('You do not have access to this.', 'FORBIDDEN');
  }
  return user;
}

function cleanRecord(r) {
  const out = { ...r };
  NEEDS.forEach(n => { out[n] = out[n] === 'Yes' ? 'Yes' : 'No'; });
  return out;
}

function findValidToken(db, token) {
  if (!token) throw new AppError('This link is not valid.');
  const t = db.tokens.find(x => x.token === token);
  if (!t) throw new AppError('This link is not valid. Ask the admin to resend your invite.');
  if (t.used) throw new AppError('This link has already been used. Sign in, or use "Forgot password".');
  if (new Date(t.expiresAt).getTime() < Date.now()) {
    throw new AppError('This link has expired. Ask the admin to resend your invite, or use "Forgot password".');
  }
  return t;
}

function baseUrlFromReq(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = req.headers.host || ('localhost:' + PORT);
  return proto + '://' + host;
}

const ROUTES = {
  async 'auth.login'(p, _t, _req) {
    const email = normEmail(p.email);
    const password = String(p.password || '');
    if (!email || !password) throw new AppError('Enter your email and password.');

    const entry = failedAttempts.get(email);
    if (entry && entry.count >= CONFIG.MAX_FAILED_LOGINS && Date.now() < entry.until) {
      throw new AppError('Too many attempts. Try again in ' + CONFIG.LOCK_MINUTES + ' minutes.');
    }

    const db = await readDb();
    const user = db.users.find(u => u.email === email);
    const fail = () => {
      const prev = (entry && Date.now() < entry.until) ? entry.count : 0;
      failedAttempts.set(email, { count: prev + 1, until: Date.now() + CONFIG.LOCK_MINUTES * 60000 });
      return new AppError('Incorrect email or password.');
    };

    if (!user || !user.passwordHash) {
      if (user && user.status === 'invited') {
        throw new AppError('Your account is not activated yet. Use the link in your invite mail to set a password.');
      }
      throw fail();
    }
    if (!verifyPassword(password, user.passwordHash)) throw fail();
    if (user.status === 'disabled') {
      throw new AppError('Your account has been disabled. Contact the admin.');
    }

    failedAttempts.delete(email);
    const token = signSessionToken(user);
    const now = Date.now();
    db.sessions = db.sessions.filter(s => new Date(s.expiresAt).getTime() >= now);
    user.lastLogin = nowIso();
    await writeDb(db);
    return { token, user: publicUser(user) };
  },

  async 'auth.me'(_p, token) {
    const db = await readDb();
    return publicUser(requireUser(db, token));
  },

  async 'auth.logout'(_p, token) {
    if (token) {
      const db = await readDb();
      db.sessions = db.sessions.filter(s => s.token !== token);
      if (token.includes('.')) {
        db.revokedTokens = (db.revokedTokens || []).slice(-100);
        db.revokedTokens.push(token);
      }
      await writeDb(db);
    }
    return true;
  },

  async 'auth.verifyToken'(p) {
    const db = await readDb();
    const t = findValidToken(db, p.token);
    const user = db.users.find(u => u.email === t.email);
    if (!user) throw new AppError('This link is no longer valid.');
    return { name: user.name, email: user.email, type: t.type, role: user.role };
  },

  async 'auth.setPassword'(p) {
    const password = String(p.password || '');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw new AppError('Password must be at least 8 characters with letters and numbers.');
    }
    const db = await readDb();
    const t = findValidToken(db, p.token);
    const user = db.users.find(u => u.email === t.email);
    if (!user) throw new AppError('This link is no longer valid.');
    if (user.status === 'disabled') throw new AppError('Your account has been disabled. Contact the admin.');

    const salt = crypto.randomBytes(8).toString('hex');
    user.passwordHash = hashPassword(password, salt);
    if (user.status !== 'active') {
      user.status = 'active';
      user.activatedAt = nowIso();
    }
    db.tokens.forEach(x => { if (x.email === user.email) x.used = true; });
    db.sessions = db.sessions.filter(s => s.userId !== user.id);
    await writeDb(db);
    return { email: user.email };
  },

  async 'auth.forgot'(p, _t, req) {
    const email = normEmail(p.email);
    const db = await readDb();
    let demoLink = '';
    const user = db.users.find(u => u.email === email);
    if (user && user.status !== 'disabled') {
      const isInvite = user.status !== 'active';
      const token = randomToken();
      db.tokens.push({
        token,
        email,
        type: isInvite ? 'invite' : 'reset',
        expiresAt: new Date(Date.now() + (isInvite ? CONFIG.INVITE_HOURS : CONFIG.RESET_HOURS) * 3600e3).toISOString(),
        used: false,
        createdAt: nowIso(),
      });
      await writeDb(db);
      demoLink = baseUrlFromReq(req) + '/set-password.html?token=' + token;
    }
    return { sent: true, demoLink };
  },

  async 'admin.addEmployee'(p, token, req) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const name = String(p.name || '').trim();
    const email = normEmail(p.email);
    const phone = String(p.phone || '').trim();
    if (name.length < 2) throw new AppError('Enter the employee name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid mail ID.');
    if (db.users.some(u => u.email === email)) throw new AppError('An account with this mail ID already exists.');

    const user = {
      id: uid('EMP'),
      name,
      email,
      phone,
      role: 'employee',
      status: 'invited',
      passwordHash: '',
      createdAt: nowIso(),
      invitedAt: nowIso(),
      activatedAt: '',
      lastLogin: '',
    };
    db.users.push(user);
    const invToken = randomToken();
    db.tokens.push({
      token: invToken,
      email,
      type: 'invite',
      expiresAt: new Date(Date.now() + CONFIG.INVITE_HOURS * 3600e3).toISOString(),
      used: false,
      createdAt: nowIso(),
    });
    await writeDb(db);
    const out = publicUser(user);
    out.demoLink = baseUrlFromReq(req) + '/set-password.html?token=' + invToken;
    return out;
  },

  async 'admin.resendInvite'(p, token, req) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const user = db.users.find(u => u.id === p.id && u.role === 'employee');
    if (!user) throw new AppError('Employee not found.');
    if (user.status === 'active') throw new AppError('This employee has already set a password.');

    const invToken = randomToken();
    db.tokens.push({
      token: invToken,
      email: user.email,
      type: 'invite',
      expiresAt: new Date(Date.now() + CONFIG.INVITE_HOURS * 3600e3).toISOString(),
      used: false,
      createdAt: nowIso(),
    });
    user.invitedAt = nowIso();
    await writeDb(db);
    return { sent: true, demoLink: baseUrlFromReq(req) + '/set-password.html?token=' + invToken };
  },

  async 'admin.deleteEmployee'(p, token) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const user = db.users.find(u => u.id === p.id && u.role === 'employee');
    if (!user) throw new AppError('Employee not found.');
    db.users = db.users.filter(u => u.id !== user.id);
    db.tokens = db.tokens.filter(t => t.email !== user.email);
    db.sessions = db.sessions.filter(s => s.userId !== user.id);
    await writeDb(db);
    return { deleted: user.id };
  },

  async 'admin.setStatus'(p, token) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const user = db.users.find(u => u.id === p.id && u.role === 'employee');
    if (!user) throw new AppError('Employee not found.');
    const next = p.status === 'disabled' ? 'disabled' : (user.passwordHash ? 'active' : 'invited');
    user.status = next;
    if (next === 'disabled') db.sessions = db.sessions.filter(s => s.userId !== user.id);
    await writeDb(db);
    return { id: user.id, status: next };
  },

  async 'admin.employees'(_p, token) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    return db.users.filter(u => u.role === 'employee').map(u => {
      const mine = db.records.filter(r => r.employeeId === u.id);
      const pu = publicUser(u);
      pu.records = mine.length;
      pu.lastSubmission = mine.reduce((a, r) => (r.submittedAt > a ? r.submittedAt : a), '');
      return pu;
    });
  },

  async 'admin.records'(p, token) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const rows = p && p.employeeId ? db.records.filter(r => r.employeeId === p.employeeId) : db.records;
    return rows.map(cleanRecord);
  },

  async 'admin.deleteRecord'(p, token) {
    const db = await readDb();
    requireUser(db, token, 'admin');
    const before = db.records.length;
    db.records = db.records.filter(r => r.id !== p.id);
    if (db.records.length === before) throw new AppError('Record not found.');
    await writeDb(db);
    return { deleted: p.id };
  },

  async 'emp.records'(_p, token) {
    const db = await readDb();
    const user = requireUser(db, token, 'employee');
    return db.records.filter(r => r.employeeId === user.id).map(cleanRecord);
  },

  async 'emp.submit'(p, token) {
    const db = await readDb();
    const user = requireUser(db, token, 'employee');
    const s = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 500);
    const today = new Date().toISOString().slice(0, 10);
    const rec = {
      id: uid('FR'),
      employeeId: user.id,
      employeeName: user.name,
      employeeEmail: user.email,
      farmerName: s(p.farmerName),
      village: s(p.village),
      phone: s(p.phone).replace(/[^\d+]/g, ''),
      visitDate: s(p.visitDate) || today,
      crop: s(p.crop),
      area: s(p.area),
      latitude: s(p.latitude),
      longitude: s(p.longitude),
      accuracy: s(p.accuracy),
      address: s(p.address),
      nextVisit: s(p.nextVisit),
      others: s(p.others, 1000),
      submittedAt: nowIso(),
    };
    NEEDS.forEach(n => { rec[n] = (p[n] === true || p[n] === 'true' || p[n] === 'Yes') ? 'Yes' : 'No'; });
    if (!rec.farmerName) throw new AppError('Farmer name is required.');
    if (!rec.village) throw new AppError('Village is required.');
    if (!/^\+?\d{10,13}$/.test(rec.phone)) throw new AppError('Enter a valid 10-digit phone number.');
    if (!rec.crop) throw new AppError('Crop is required.');
    if (!rec.area) throw new AppError('Area is required.');
    if (!rec.latitude || !rec.longitude) throw new AppError('Capture the current location before submitting.');
    db.records.push(rec);
    await writeDb(db);
    return cleanRecord(rec);
  },
};

/* ============================= HTTP SERVER =============================== */

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > 1024 * 1024) {
        reject(new AppError('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  let clean = decodeURIComponent(urlPath.split('?')[0]);
  if (clean === '/') clean = '/index.html';
  if (BLOCKED_FILES.has(clean) || BLOCKED_PREFIXES.some(p => clean.startsWith(p))) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const full = path.resolve(ROOT, '.' + clean);
  if (!full.startsWith(ROOT + path.sep) && full !== ROOT) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Referrer-Policy': 'same-origin',
      'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()',
    };
    if (clean === '/sw.js' || clean === '/assets/js/config.js') {
      headers['Cache-Control'] = 'no-cache';
    }
    res.writeHead(200, headers);
    fs.createReadStream(full).pipe(res);
  });
}

function isValidCsrf(req) {
  if (req.headers['x-requested-with'] !== 'UzhavarChoice') return false;
  const host = req.headers.host;
  const origin = req.headers.origin || req.headers.referer;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return false;
    } catch (e) {
      return false;
    }
  }
  return true;
}

async function handleRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api' || urlPath === '/api/index.js') {
    if (req.method === 'GET') {
      return sendJson(res, 200, { ok: true, app: CONFIG.APP_NAME, db: HAS_KV ? 'kv' : (IS_VERCEL ? 'tmp-json' : 'json'), time: nowIso() });
    }
    if (req.method === 'POST') {
      if (!isValidCsrf(req)) {
        return sendJson(res, 403, { ok: false, error: 'Cross-site request blocked.', code: 'CSRF' });
      }
      let body = {};
      try {
        const raw = await readBody(req);
        body = JSON.parse(raw || '{}');
      } catch (e) {
        return sendJson(res, 400, { ok: false, error: 'Invalid request' });
      }
      try {
        const action = String(body.action || '');
        const handler = ROUTES[action];
        if (!handler) throw new AppError('Unknown action: ' + action);
        const data = await handler(body.payload || {}, body.token || '', req);
        return sendJson(res, 200, { ok: true, data });
      } catch (err) {
        const msg = err instanceof AppError ? err.message : 'Server error. Please try again.';
        if (!(err instanceof AppError)) console.error(err);
        return sendJson(res, 200, { ok: false, error: msg, code: err.code || 'ERR' });
      }
    }
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res, urlPath);
  }
  res.writeHead(405);
  res.end('Method not allowed');
}

if (require.main === module) {
  ensureLocalDb();
  const server = http.createServer(handleRequest);
  server.listen(PORT, () => {
    console.log(`${CONFIG.APP_NAME} running at http://localhost:${PORT} (DB: ${HAS_KV ? 'KV' : DB_FILE})`);
  });
}

module.exports = handleRequest;
