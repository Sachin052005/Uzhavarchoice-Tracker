/* Uzhavar Choice — API client (Google Apps Script) + offline outbox + demo backend */
(function () {
  'use strict';
  const URL_ = (window.UC_CONFIG && UC_CONFIG.API_URL || '').trim();
  const demo = !URL_;

  class ApiError extends Error { constructor(msg, code) { super(msg); this.code = code || 'ERR'; } }

  async function remote(action, payload, token) {
    let res;
    try {
      const sameOrigin = URL_.startsWith('/');
      const headers = sameOrigin
        ? { 'Content-Type': 'application/json;charset=utf-8', 'X-Requested-With': 'UzhavarChoice' }
        : { 'Content-Type': 'text/plain;charset=utf-8' }; // Apps Script can't answer CORS OPTIONS
      res = await fetch(URL_, { method: 'POST', redirect: 'follow', headers, body: JSON.stringify({ action, payload: payload || {}, token: token || '' }) });
    } catch (e) {
      throw new ApiError(URL_.startsWith('/') ? 'Cannot reach the backend server. Make sure "npm start" is running.' : 'No internet connection. Check your network and try again.', 'NETWORK');
    }
    let j;
    try { j = await res.json(); } catch (e) { throw new ApiError(URL_.startsWith('/') ? 'Server is not responding. Make sure the backend is running (npm start).' : 'The server sent an unexpected reply. Check the Apps Script deployment (access: Anyone).', 'BAD_REPLY'); }
    if (!j.ok) throw new ApiError(j.error || 'Something went wrong.', j.code);
    return j.data;
  }

  /* ======================== DEMO BACKEND (browser only) ======================== */
  const DKEY = 'uc_demo_db';
  const NEEDS = ['seed', 'pesticide', 'fertilizer', 'drip', 'machinery', 'nursery', 'sprayer'];
  const rid = p => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const tok = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
  const nowIso = () => new Date().toISOString();
  const ymdOff = d => { const t = new Date(); t.setDate(t.getDate() + d); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); }

  const ADMIN_SEED = { id: 'ADM-0', name: 'Uzhavar Choice Admin', email: 'uzhavarchoice@gmail.com', phone: '', role: 'admin', status: 'active', pw: 'uc2026:57feec7655709011c7c2b0932f681cc279bd2b94f3e729710f0e1f069281dced' };
  function seed() {
    const db = { users: [], tokens: [], sessions: [], records: [] };
    db.users.push({ ...ADMIN_SEED, createdAt: nowIso(), lastLogin: '' });
    return db;
  }
  const load = () => {
    try {
      const db = JSON.parse(localStorage.getItem(DKEY)) || seed();
      if (!db.users.some(u => u.email === ADMIN_SEED.email)) {
        db.users.unshift({ ...ADMIN_SEED, createdAt: nowIso(), lastLogin: '' });
        save(db);
      }
      return db;
    } catch (e) { return seed(); }
  };
  const save = db => { try { localStorage.setItem(DKEY, JSON.stringify(db)); } catch (e) { /* ignore */ } };
  const pub = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role, status: u.status, createdAt: u.createdAt, lastLogin: u.lastLogin || '' });

  async function local(action, p, token) {
    await new Promise(r => setTimeout(r, 350 + Math.random() * 300));
    const db = load();
    const need = role => {
      const s = db.sessions.find(x => x.token === token);
      const u = s && db.users.find(x => x.id === s.userId);
      if (!u || u.status === 'disabled') throw new ApiError('Your session has expired. Please sign in again.', 'AUTH');
      if (role && u.role !== role) throw new ApiError('You do not have access to this.', 'FORBIDDEN');
      return u;
    };
    const pwOf = async (pw, salt) => salt === 'demo' ? 'demo:' + pw : salt + ':' + await sha(salt + pw);
    const out = (v) => { save(db); return v; };
    const email = String(p.email || '').trim().toLowerCase();
    switch (action) {
      case 'auth.login': {
        const u = db.users.find(x => x.email === email);
        if (u && !u.pw && u.status === 'invited') throw new ApiError('Your account is not activated yet. Use the link in your invite mail to set a password.');
        if (!u || !u.pw) throw new ApiError('Incorrect email or password.');
        const salt = u.pw.split(':')[0];
        if (await pwOf(String(p.password || ''), salt) !== u.pw) throw new ApiError('Incorrect email or password.');
        if (u.status === 'disabled') throw new ApiError('Your account has been disabled. Contact the admin.');
        const t = tok(); db.sessions.push({ token: t, userId: u.id }); u.lastLogin = nowIso();
        return out({ token: t, user: pub(u) });
      }
      case 'auth.me': return pub(need());
      case 'auth.logout': db.sessions = db.sessions.filter(s => s.token !== token); return out(true);
      case 'auth.verifyToken': {
        const t = db.tokens.find(x => x.token === p.token);
        if (!t) throw new ApiError('This link is not valid. Ask the admin to resend your invite.');
        if (t.used) throw new ApiError('This link has already been used. Sign in, or use "Forgot password".');
        const u = db.users.find(x => x.email === t.email);
        return { name: u.name, email: u.email, type: t.type, role: u.role };
      }
      case 'auth.setPassword': {
        const pw = String(p.password || '');
        if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new ApiError('Password must be at least 8 characters with letters and numbers.');
        const t = db.tokens.find(x => x.token === p.token && !x.used);
        if (!t) throw new ApiError('This link is no longer valid.');
        const u = db.users.find(x => x.email === t.email);
        const salt = tok().slice(0, 12); u.pw = await pwOf(pw, salt);
        if (u.status === 'invited') u.status = 'active';
        db.tokens.forEach(x => { if (x.email === u.email) x.used = true; });
        db.sessions = db.sessions.filter(s => s.userId !== u.id);
        return out({ email: u.email });
      }
      case 'auth.forgot': {
        const u = db.users.find(x => x.email === email);
        let demoLink = '';
        if (u && u.status !== 'disabled') { const t = tok(); db.tokens.push({ token: t, email, type: u.status === 'active' ? 'reset' : 'invite' }); demoLink = location.origin + location.pathname.replace(/[^/]*$/, '') + 'set-password.html?token=' + t; }
        return out({ sent: true, demoLink });
      }
      case 'admin.addEmployee': {
        need('admin');
        const name = String(p.name || '').trim();
        if (name.length < 2) throw new ApiError('Enter the employee name.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('Enter a valid mail ID.');
        if (db.users.some(u => u.email === email)) throw new ApiError('An account with this mail ID already exists.');
        const u = { id: rid('EMP'), name, email, phone: String(p.phone || ''), role: 'employee', status: 'invited', pw: '', createdAt: nowIso(), lastLogin: '' };
        db.users.push(u); const t = tok(); db.tokens.push({ token: t, email, type: 'invite' });
        const r = pub(u); r.demoLink = location.origin + location.pathname.replace(/[^/]*$/, '') + 'set-password.html?token=' + t;
        return out(r);
      }
      case 'admin.resendInvite': {
        need('admin'); const u = db.users.find(x => x.id === p.id);
        if (!u) throw new ApiError('Employee not found.');
        if (u.status === 'active') throw new ApiError('This employee has already set a password.');
        const t = tok(); db.tokens.push({ token: t, email: u.email, type: 'invite' });
        return out({ sent: true, demoLink: location.origin + location.pathname.replace(/[^/]*$/, '') + 'set-password.html?token=' + t });
      }
      case 'admin.setStatus': {
        need('admin'); const u = db.users.find(x => x.id === p.id && x.role === 'employee');
        if (!u) throw new ApiError('Employee not found.');
        u.status = p.status === 'disabled' ? 'disabled' : (u.pw ? 'active' : 'invited');
        if (u.status === 'disabled') db.sessions = db.sessions.filter(s => s.userId !== u.id);
        return out({ id: u.id, status: u.status });
      }
      case 'admin.deleteEmployee': {
        need('admin'); const u = db.users.find(x => x.id === p.id && x.role === 'employee');
        if (!u) throw new ApiError('Employee not found.');
        db.users = db.users.filter(x => x.id !== u.id);
        db.tokens = db.tokens.filter(t => t.email !== u.email);
        db.sessions = db.sessions.filter(s => s.userId !== u.id);
        return out({ deleted: u.id });
      }
      case 'admin.employees': {
        need('admin');
        return db.users.filter(u => u.role === 'employee').map(u => {
          const mine = db.records.filter(r => r.employeeId === u.id);
          const x = pub(u); x.records = mine.length; x.lastSubmission = mine.reduce((a, r) => r.submittedAt > a ? r.submittedAt : a, ''); return x;
        });
      }
      case 'admin.records': need('admin'); return db.records.filter(r => !p.employeeId || r.employeeId === p.employeeId);
      case 'admin.deleteRecord': need('admin'); db.records = db.records.filter(r => r.id !== p.id); return out({ deleted: p.id });
      case 'emp.records': { const u = need('employee'); return db.records.filter(r => r.employeeId === u.id); }
      case 'emp.submit': {
        const u = need('employee');
        const s = v => String(v == null ? '' : v).trim();
        const r = { id: rid('FR'), employeeId: u.id, employeeName: u.name, employeeEmail: u.email, farmerName: s(p.farmerName), village: s(p.village), phone: s(p.phone).replace(/[^\d+]/g, ''), visitDate: s(p.visitDate), crop: s(p.crop), area: s(p.area), latitude: s(p.latitude), longitude: s(p.longitude), accuracy: s(p.accuracy), address: s(p.address), nextVisit: s(p.nextVisit), others: s(p.others), submittedAt: nowIso() };
        NEEDS.forEach(n => { r[n] = p[n] === true || p[n] === 'Yes' ? 'Yes' : 'No'; });
        if (!r.farmerName || !r.village || !r.crop || !r.area) throw new ApiError('Fill all required fields.');
        if (!/^\+?\d{10,13}$/.test(r.phone)) throw new ApiError('Enter a valid 10-digit phone number.');
        if (!r.latitude) throw new ApiError('Capture the current location before submitting.');
        db.records.push(r); return out(r);
      }
      default: throw new ApiError('Unknown action: ' + action);
    }
  }

  async function call(action, payload, token) {
    try {
      return demo ? await local(action, payload || {}, token) : await remote(action, payload, token);
    } catch (e) {
      if (e.code === 'AUTH' && !/^auth\.(login|verifyToken|setPassword|forgot)$/.test(action)) {
        try { localStorage.removeItem('uc_session'); } catch (x) { /* ignore */ }
        setTimeout(() => location.replace('index.html?expired=1'), 1200);
      }
      throw e;
    }
  }

  /* ======================== OFFLINE OUTBOX (field submissions) ======================== */
  const OKEY = 'uc_outbox';
  const outbox = {
    list() { try { return JSON.parse(localStorage.getItem(OKEY)) || []; } catch (e) { return []; } },
    add(item) { const l = outbox.list(); l.push(item); try { localStorage.setItem(OKEY, JSON.stringify(l)); } catch (e) { /* ignore */ } },
    set(l) { try { localStorage.setItem(OKEY, JSON.stringify(l)); } catch (e) { /* ignore */ } },
    async flush(token) {
      const l = outbox.list(); if (!l.length || !navigator.onLine) return { sent: 0, left: l.length };
      const left = []; let sent = 0;
      for (const item of l) {
        try { await call('emp.submit', item.payload, token); sent++; }
        catch (e) { if (e.code === 'NETWORK') left.push(item); else { item.error = e.message; left.push(item); } }
      }
      outbox.set(left);
      return { sent, left: left.length };
    },
  };

  window.API = { call, demo, ApiError, outbox };
})();
