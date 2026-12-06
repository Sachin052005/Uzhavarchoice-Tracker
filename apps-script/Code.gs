/**
 * ============================================================================
 *  UZHAVAR CHOICE — Field Tracker backend (Google Apps Script)
 *  Google Sheet = database · Gmail (uzhavarchoice@gmail.com) = mail sender
 * ----------------------------------------------------------------------------
 *  HOW TO INSTALL (full steps in README.md):
 *   1. Sign in to Google as uzhavarchoice@gmail.com
 *   2. Open the Google Sheet → Extensions → Apps Script → paste this file.
 *   3. Set CONFIG.APP_URL below to your Vercel / Render URL.
 *   4. Run  setup()  once (Run ▶). Approve the permissions.
 *      → creates the tabs and mails the admin a "set your password" link.
 *   5. Deploy → New deployment → Web app
 *        Execute as: Me   ·   Who has access: Anyone
 *      Copy the /exec URL into  assets/js/config.js → API_URL
 *
 *  Mail is sent by the Google account that owns this script, so no
 *  SMTP / app password is needed (and none should ever be put in front-end code).
 * ============================================================================
 */

const CONFIG = {
  SHEET_ID: '1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE',
  APP_URL: 'https://your-app.vercel.app',   // ← change to your deployed URL (no trailing slash)
  ADMIN_EMAIL: 'uzhavarchoice@gmail.com',
  ADMIN_NAME: 'Uzhavar Choice Admin',
  APP_NAME: 'Uzhavar Choice',
  SESSION_DAYS: 7,
  INVITE_HOURS: 72,
  RESET_HOURS: 2,
  HASH_ROUNDS: 250,
  MAX_FAILED_LOGINS: 5,
  LOCK_MINUTES: 15,
};

const SHEETS = {
  Users: ['id', 'name', 'email', 'phone', 'role', 'status', 'passwordHash', 'salt', 'createdAt', 'invitedAt', 'activatedAt', 'lastLogin'],
  Tokens: ['token', 'email', 'type', 'expiresAt', 'used', 'createdAt'],
  Sessions: ['token', 'userId', 'role', 'expiresAt', 'createdAt'],
  FarmerRecords: ['id', 'employeeId', 'employeeName', 'employeeEmail', 'farmerName', 'village', 'phone', 'visitDate',
    'crop', 'area', 'seed', 'pesticide', 'fertilizer', 'drip', 'machinery', 'nursery', 'sprayer',
    'latitude', 'longitude', 'accuracy', 'address', 'nextVisit', 'others', 'submittedAt'],
};
const NEEDS = ['seed', 'pesticide', 'fertilizer', 'drip', 'machinery', 'nursery', 'sprayer'];

/* ============================== ENTRY POINTS ============================== */

function doGet(e) {
  return json_({ ok: true, app: CONFIG.APP_NAME, time: new Date().toISOString() });
}

function doPost(e) {
  let body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'Invalid request' });
  }
  try {
    const action = String(body.action || '');
    const handler = ROUTES[action];
    if (!handler) throw new AppError('Unknown action: ' + action);
    const data = handler(body.payload || {}, body.token || '');
    return json_({ ok: true, data: data });
  } catch (err) {
    const msg = err instanceof AppError ? err.message : 'Server error. Please try again.';
    if (!(err instanceof AppError)) console.error(err && err.stack || err);
    return json_({ ok: false, error: msg, code: err.code || 'ERR' });
  }
}

const ROUTES = {
  // public
  'auth.login': login_,
  'auth.verifyToken': verifyToken_,
  'auth.setPassword': setPassword_,
  'auth.forgot': forgotPassword_,
  // any signed-in user
  'auth.me': (p, t) => publicUser_(requireUser_(t)),
  'auth.logout': logout_,
  // admin
  'admin.addEmployee': (p, t) => addEmployee_(requireUser_(t, 'admin'), p),
  'admin.resendInvite': (p, t) => resendInvite_(requireUser_(t, 'admin'), p),
  'admin.setStatus': (p, t) => setEmployeeStatus_(requireUser_(t, 'admin'), p),
  'admin.employees': (p, t) => listEmployees_(requireUser_(t, 'admin')),
  'admin.records': (p, t) => listRecords_(requireUser_(t, 'admin'), p),
  'admin.deleteRecord': (p, t) => deleteRecord_(requireUser_(t, 'admin'), p),
  // employee
  'emp.submit': (p, t) => submitRecord_(requireUser_(t, 'employee'), p),
  'emp.records': (p, t) => {
    const u = requireUser_(t, 'employee');
    return readAll_('FarmerRecords').filter(r => r.employeeId === u.id).map(cleanRecord_);
  },
};

/* ================================ SETUP =================================== */

/** Run once from the editor. Safe to run again (won't duplicate anything). */
function setup() {
  const ss = ss_();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SHEETS[name];
    const first = sh.getRange(1, 1, 1, headers.length).getValues()[0];
    if (first.join('') === '') {
      sh.getRange(1, 1, 1, headers.length).setValues([headers])
        .setFontWeight('bold').setBackground('#0f2a1a').setFontColor('#9be15d');
      sh.setFrozenRows(1);
    }
  });
  PropertiesService.getScriptProperties().setProperty('APP_URL', CONFIG.APP_URL.replace(/\/+$/, ''));

  const users = readAll_('Users');
  let admin = users.find(u => u.role === 'admin');
  if (!admin) {
    admin = {
      id: uid_('ADM'), name: CONFIG.ADMIN_NAME, email: CONFIG.ADMIN_EMAIL.toLowerCase(), phone: '',
      role: 'admin', status: 'invited', passwordHash: '', salt: '', createdAt: now_(), invitedAt: now_(),
      activatedAt: '', lastLogin: '',
    };
    append_('Users', admin);
  }
  if (admin.status !== 'active') {
    const token = createToken_(admin.email, 'invite', CONFIG.INVITE_HOURS);
    sendInviteMail_(admin, token, true);
    Logger.log('Admin set-password link mailed to ' + admin.email);
  } else {
    Logger.log('Admin already active: ' + admin.email);
  }
}

/** If you change APP_URL later, edit CONFIG.APP_URL and run this. */
function updateAppUrl() {
  PropertiesService.getScriptProperties().setProperty('APP_URL', CONFIG.APP_URL.replace(/\/+$/, ''));
  Logger.log('APP_URL = ' + appUrl_());
}

/** Sends a test mail to the admin address so you can preview the template. */
function sendTestMail() {
  sendInviteMail_({ name: 'Test Employee', email: CONFIG.ADMIN_EMAIL }, 'preview-token', false);
}

/* ================================ AUTH ==================================== */

function login_(p) {
  const email = normEmail_(p.email);
  const password = String(p.password || '');
  if (!email || !password) throw new AppError('Enter your email and password.');

  const cache = CacheService.getScriptCache();
  const lockKey = 'fail_' + email;
  const fails = Number(cache.get(lockKey) || 0);
  if (fails >= CONFIG.MAX_FAILED_LOGINS) {
    throw new AppError('Too many attempts. Try again in ' + CONFIG.LOCK_MINUTES + ' minutes.');
  }

  const user = readAll_('Users').find(u => u.email === email);
  const bad = () => {
    cache.put(lockKey, String(fails + 1), CONFIG.LOCK_MINUTES * 60);
    return new AppError('Incorrect email or password.');
  };
  if (!user || !user.passwordHash) {
    if (user && user.status === 'invited') throw new AppError('Your account is not activated yet. Use the link in your invite mail to set a password.');
    throw bad();
  }
  if (hash_(password, user.salt) !== user.passwordHash) throw bad();
  if (user.status === 'disabled') throw new AppError('Your account has been disabled. Contact the admin.');

  cache.remove(lockKey);
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  append_('Sessions', {
    token: token, userId: user.id, role: user.role,
    expiresAt: new Date(Date.now() + CONFIG.SESSION_DAYS * 864e5).toISOString(), createdAt: now_(),
  });
  update_('Users', 'id', user.id, { lastLogin: now_() });
  pruneSessions_();
  return { token: token, user: publicUser_(user) };
}

function logout_(p, token) {
  if (token) {
    deleteWhere_('Sessions', r => r.token === token);
    CacheService.getScriptCache().remove('s_' + token);
  }
  return true;
}

function requireUser_(token, role) {
  if (!token) throw new AppError('Please sign in again.', 'AUTH');
  const cache = CacheService.getScriptCache();
  let userId = cache.get('s_' + token);
  if (!userId) {
    const s = readAll_('Sessions').find(x => x.token === token);
    if (!s || new Date(s.expiresAt) < new Date()) throw new AppError('Your session has expired. Please sign in again.', 'AUTH');
    userId = s.userId;
    cache.put('s_' + token, userId, 600);
  }
  const user = readAll_('Users').find(u => u.id === userId);
  if (!user || user.status === 'disabled') throw new AppError('Your account is not active.', 'AUTH');
  if (role && user.role !== role) throw new AppError('You do not have access to this.', 'FORBIDDEN');
  return user;
}

function verifyToken_(p) {
  const t = findValidToken_(p.token);
  const user = readAll_('Users').find(u => u.email === t.email);
  if (!user) throw new AppError('This link is no longer valid.');
  return { name: user.name, email: user.email, type: t.type, role: user.role };
}

function setPassword_(p) {
  const password = String(p.password || '');
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new AppError('Password must be at least 8 characters with letters and numbers.');
  }
  return withLock_(() => {
    const t = findValidToken_(p.token);
    const user = readAll_('Users').find(u => u.email === t.email);
    if (!user) throw new AppError('This link is no longer valid.');
    if (user.status === 'disabled') throw new AppError('Your account has been disabled. Contact the admin.');
    const salt = Utilities.getUuid();
    const patch = { passwordHash: hash_(password, salt), salt: salt };
    if (user.status !== 'active') { patch.status = 'active'; patch.activatedAt = now_(); }
    update_('Users', 'id', user.id, patch);
    // burn every open token for this email
    const sh = sheet_('Tokens');
    const rows = readAll_('Tokens');
    rows.forEach((r, i) => { if (r.email === user.email && String(r.used) !== 'true') sh.getRange(i + 2, 5).setValue('true'); });
    // sign out other devices
    deleteWhere_('Sessions', r => r.userId === user.id);
    return { email: user.email };
  });
}

function forgotPassword_(p) {
  const email = normEmail_(p.email);
  const cache = CacheService.getScriptCache();
  if (email && !cache.get('forgot_' + email)) {
    const user = readAll_('Users').find(u => u.email === email);
    if (user && user.status !== 'disabled') {
      const isInvite = user.status !== 'active';
      const token = createToken_(email, isInvite ? 'invite' : 'reset', isInvite ? CONFIG.INVITE_HOURS : CONFIG.RESET_HOURS);
      if (isInvite) sendInviteMail_(user, token, user.role === 'admin');
      else sendResetMail_(user, token);
      cache.put('forgot_' + email, '1', 120);
    }
  }
  // Same answer whether or not the email exists.
  return { sent: true };
}

/* =============================== ADMIN ==================================== */

function addEmployee_(admin, p) {
  const name = String(p.name || '').trim();
  const email = normEmail_(p.email);
  const phone = String(p.phone || '').trim();
  if (name.length < 2) throw new AppError('Enter the employee name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid mail ID.');
  return withLock_(() => {
    if (readAll_('Users').some(u => u.email === email)) throw new AppError('An account with this mail ID already exists.');
    const user = {
      id: uid_('EMP'), name: name, email: email, phone: phone, role: 'employee', status: 'invited',
      passwordHash: '', salt: '', createdAt: now_(), invitedAt: now_(), activatedAt: '', lastLogin: '',
    };
    append_('Users', user);
    const token = createToken_(email, 'invite', CONFIG.INVITE_HOURS);
    sendInviteMail_(user, token, false);
    return publicUser_(user);
  });
}

function resendInvite_(admin, p) {
  const user = readAll_('Users').find(u => u.id === p.id && u.role === 'employee');
  if (!user) throw new AppError('Employee not found.');
  if (user.status === 'active') throw new AppError('This employee has already set a password.');
  const token = createToken_(user.email, 'invite', CONFIG.INVITE_HOURS);
  sendInviteMail_(user, token, false);
  update_('Users', 'id', user.id, { invitedAt: now_() });
  return { sent: true };
}

function setEmployeeStatus_(admin, p) {
  const status = p.status === 'disabled' ? 'disabled' : 'enabled';
  const user = readAll_('Users').find(u => u.id === p.id && u.role === 'employee');
  if (!user) throw new AppError('Employee not found.');
  const next = status === 'disabled' ? 'disabled' : (user.passwordHash ? 'active' : 'invited');
  update_('Users', 'id', user.id, { status: next });
  if (next === 'disabled') deleteWhere_('Sessions', r => r.userId === user.id);
  return { id: user.id, status: next };
}

function listEmployees_() {
  const recs = readAll_('FarmerRecords');
  const count = {}, last = {};
  recs.forEach(r => {
    count[r.employeeId] = (count[r.employeeId] || 0) + 1;
    if (!last[r.employeeId] || r.submittedAt > last[r.employeeId]) last[r.employeeId] = r.submittedAt;
  });
  return readAll_('Users').filter(u => u.role === 'employee').map(u => {
    const pu = publicUser_(u);
    pu.records = count[u.id] || 0;
    pu.lastSubmission = last[u.id] || '';
    return pu;
  });
}

function listRecords_(admin, p) {
  let rows = readAll_('FarmerRecords');
  if (p && p.employeeId) rows = rows.filter(r => r.employeeId === p.employeeId);
  return rows.map(cleanRecord_);
}

function deleteRecord_(admin, p) {
  const n = withLock_(() => deleteWhere_('FarmerRecords', r => r.id === p.id));
  if (!n) throw new AppError('Record not found.');
  return { deleted: p.id };
}

/* ============================== EMPLOYEE ================================== */

function submitRecord_(user, p) {
  const s = v => String(v == null ? '' : v).trim().slice(0, 500);
  const rec = {
    id: uid_('FR'),
    employeeId: user.id, employeeName: user.name, employeeEmail: user.email,
    farmerName: s(p.farmerName), village: s(p.village), phone: s(p.phone).replace(/[^\d+]/g, ''),
    visitDate: s(p.visitDate) || Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'),
    crop: s(p.crop), area: s(p.area),
    latitude: s(p.latitude), longitude: s(p.longitude), accuracy: s(p.accuracy), address: s(p.address),
    nextVisit: s(p.nextVisit), others: s(p.others).slice(0, 1000), submittedAt: now_(),
  };
  NEEDS.forEach(n => { rec[n] = p[n] === true || p[n] === 'true' || p[n] === 'Yes' ? 'Yes' : 'No'; });
  if (!rec.farmerName) throw new AppError('Farmer name is required.');
  if (!rec.village) throw new AppError('Village is required.');
  if (!/^\+?\d{10,13}$/.test(rec.phone)) throw new AppError('Enter a valid 10-digit phone number.');
  if (!rec.crop) throw new AppError('Crop is required.');
  if (!rec.area) throw new AppError('Area is required.');
  if (!rec.latitude || !rec.longitude) throw new AppError('Capture the current location before submitting.');
  withLock_(() => append_('FarmerRecords', rec));
  return cleanRecord_(rec);
}

/* ================================ MAIL ==================================== */

function sendInviteMail_(user, token, isAdmin) {
  const link = appUrl_() + '/set-password.html?token=' + encodeURIComponent(token);
  const html = mailTemplate_({
    preheader: 'Your ' + CONFIG.APP_NAME + ' account is ready — set your password to get started.',
    badge: isAdmin ? 'ADMIN ACCESS' : 'WELCOME TO THE FIELD TEAM',
    title: 'Vanakkam, ' + esc_(user.name) + '!',
    lines: [
      isAdmin
        ? 'Your <b>admin</b> account for the ' + CONFIG.APP_NAME + ' Field Tracker has been created.'
        : 'You have been added as a <b>field employee</b> on the ' + CONFIG.APP_NAME + ' Field Tracker.',
      'Your username is your mail ID: <b style="color:#9be15d">' + esc_(user.email) + '</b>',
      'Tap the button below to set your password. The link is valid for ' + CONFIG.INVITE_HOURS + ' hours and can be used once.',
    ],
    cta: 'Set my password',
    link: link,
    steps: isAdmin ? null : ['Set your password', 'Sign in & install the app', 'Start logging farmer visits'],
  });
  MailApp.sendEmail({
    to: user.email,
    subject: '🌱 ' + CONFIG.APP_NAME + ' — set your password',
    htmlBody: html,
    body: 'Vanakkam ' + user.name + ',\n\nSet your ' + CONFIG.APP_NAME + ' password here (valid ' + CONFIG.INVITE_HOURS + 'h):\n' + link +
      '\n\nUsername: ' + user.email + '\n\n— ' + CONFIG.APP_NAME,
    name: CONFIG.APP_NAME,
  });
}

function sendResetMail_(user, token) {
  const link = appUrl_() + '/set-password.html?token=' + encodeURIComponent(token);
  MailApp.sendEmail({
    to: user.email,
    subject: '🔐 ' + CONFIG.APP_NAME + ' — reset your password',
    htmlBody: mailTemplate_({
      preheader: 'Reset your ' + CONFIG.APP_NAME + ' password.',
      badge: 'PASSWORD RESET',
      title: 'Hi ' + esc_(user.name) + ',',
      lines: [
        'We received a request to reset the password for <b style="color:#9be15d">' + esc_(user.email) + '</b>.',
        'This link is valid for ' + CONFIG.RESET_HOURS + ' hours. If you did not ask for this, you can ignore this mail.',
      ],
      cta: 'Reset password',
      link: link,
    }),
    body: 'Reset your password (valid ' + CONFIG.RESET_HOURS + 'h): ' + link,
    name: CONFIG.APP_NAME,
  });
}

function mailTemplate_(o) {
  const logo = appUrl_() + '/assets/img/mail-logo.gif';
  const year = new Date().getFullYear();
  const steps = o.steps ? '<tr><td style="padding:8px 36px 4px">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>' +
    o.steps.map((s, i) =>
      '<td width="' + Math.floor(100 / o.steps.length) + '%" valign="top" style="padding:6px;text-align:center">' +
      '<div style="width:34px;height:34px;line-height:34px;margin:0 auto 8px;border-radius:50%;background:' + (i === 0 ? '#5cb82e' : '#1d3a28') + ';color:' + (i === 0 ? '#06140d' : '#9be15d') + ';font:700 15px Arial,sans-serif">' + (i + 1) + '</div>' +
      '<div style="font:600 12px/1.4 Arial,sans-serif;color:#b9cfc0">' + s + '</div></td>').join('') +
    '</tr></table></td></tr>' : '';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light">' +
    '<style>' +
    '@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '@keyframes glow{0%,100%{box-shadow:0 0 0 0 rgba(92,184,46,.55)}50%{box-shadow:0 0 0 10px rgba(92,184,46,0)}}' +
    '@keyframes sway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}' +
    '.card{animation:rise .8s ease-out both}.cta{animation:glow 2.2s ease-in-out infinite}.leaf{display:inline-block;animation:sway 3s ease-in-out infinite;transform-origin:bottom center}' +
    '@media(max-width:600px){.px{padding-left:22px!important;padding-right:22px!important}.title{font-size:24px!important}}' +
    '</style></head>' +
    '<body style="margin:0;padding:0;background:#06140d">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + o.preheader + '</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#06140d;background-image:radial-gradient(circle at 20% 0%,#163d22 0%,#06140d 55%)">' +
    '<tr><td align="center" style="padding:36px 14px">' +
    '<table role="presentation" class="card" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#0d2216;border:1px solid #234a31;border-radius:22px;overflow:hidden">' +
    // header band with logo
    '<tr><td align="center" style="background:#ffffff;padding:26px 20px 20px;border-bottom:4px solid #5cb82e">' +
    '<img src="' + logo + '" width="240" alt="' + CONFIG.APP_NAME + '" style="display:block;width:240px;max-width:70%;height:auto;border:0"></td></tr>' +
    '<tr><td style="height:4px;background:#e8732c;line-height:4px;font-size:0">&nbsp;</td></tr>' +
    // badge + title
    '<tr><td class="px" style="padding:34px 36px 6px">' +
    '<span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#163d22;border:1px solid #2f6b3f;color:#9be15d;font:700 11px Arial,sans-serif;letter-spacing:1.5px">' +
    '<span class="leaf">🌱</span>&nbsp; ' + o.badge + '</span>' +
    '<h1 class="title" style="margin:18px 0 6px;font:800 28px/1.25 Arial,sans-serif;color:#ffffff">' + o.title + '</h1></td></tr>' +
    '<tr><td class="px" style="padding:4px 36px 8px;font:400 15px/1.7 Arial,sans-serif;color:#c9dccf">' +
    o.lines.map(l => '<p style="margin:0 0 12px">' + l + '</p>').join('') + '</td></tr>' +
    steps +
    // CTA
    '<tr><td align="center" style="padding:22px 36px 10px">' +
    '<a class="cta" href="' + o.link + '" style="display:inline-block;padding:16px 34px;border-radius:14px;background:#5cb82e;background-image:linear-gradient(135deg,#7dd34a,#4a9e22);color:#06140d;font:800 16px Arial,sans-serif;text-decoration:none">' +
    o.cta + ' &nbsp;→</a></td></tr>' +
    '<tr><td class="px" style="padding:12px 36px 30px;font:400 12px/1.6 Arial,sans-serif;color:#7f9a88">' +
    'Button not working? Copy this link into your browser:<br><a href="' + o.link + '" style="color:#e8732c;word-break:break-all">' + o.link + '</a></td></tr>' +
    // footer
    '<tr><td style="background:#0a1b11;border-top:1px solid #1d3a28;padding:20px 36px;font:400 12px/1.6 Arial,sans-serif;color:#6f8a78" class="px">' +
    '<b style="color:#9be15d">' + CONFIG.APP_NAME + '</b> · Field Tracker<br>Growing together with every farmer we meet. 🌾<br>' +
    '<span style="color:#4f6a58">© ' + year + ' ' + CONFIG.APP_NAME + '. This is an automated mail — please do not reply.</span></td></tr>' +
    '</table></td></tr></table></body></html>';
}

/* ============================== HELPERS =================================== */

function AppError(message, code) { this.message = message; this.code = code || 'ERR'; }
AppError.prototype = Object.create(Error.prototype);

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function ss_() { return SpreadsheetApp.openById(CONFIG.SHEET_ID); }
function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new AppError('Database not set up. Run setup() in Apps Script.');
  return sh;
}
function readAll_(name) {
  const sh = sheet_(name);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).filter(r => r.join('') !== '').map(r => {
    const o = {};
    headers.forEach((h, i) => {
      let v = r[i];
      if (v instanceof Date) v = name === 'FarmerRecords' && (h === 'visitDate' || h === 'nextVisit')
        ? Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd') : v.toISOString();
      o[h] = v === null || v === undefined ? '' : (typeof v === 'boolean' ? String(v) : v);
      if (typeof o[h] === 'number' && !['latitude', 'longitude', 'accuracy'].includes(h)) o[h] = String(o[h]);
    });
    return o;
  });
}
function append_(name, obj) {
  const headers = SHEETS[name];
  // store text as text so phone numbers / dates aren't reformatted by Sheets
  const row = headers.map(h => {
    const v = obj[h] === undefined ? '' : obj[h];
    return typeof v === 'string' && /^[+\d][\d.\-]*$/.test(v) && !['latitude', 'longitude', 'accuracy'].includes(h) ? "'" + v : v;
  });
  sheet_(name).appendRow(row);
}
function update_(name, key, keyVal, patch) {
  const sh = sheet_(name);
  const values = sh.getDataRange().getValues();
  const headers = values[0];
  const k = headers.indexOf(key);
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][k]) === String(keyVal)) {
      Object.keys(patch).forEach(f => {
        const c = headers.indexOf(f);
        if (c >= 0) sh.getRange(i + 1, c + 1).setValue(patch[f]);
      });
      return true;
    }
  }
  return false;
}
function deleteWhere_(name, pred) {
  const sh = sheet_(name);
  const rows = readAll_(name);
  let n = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (pred(rows[i])) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function createToken_(email, type, hours) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  append_('Tokens', { token: token, email: email, type: type, expiresAt: new Date(Date.now() + hours * 36e5).toISOString(), used: 'false', createdAt: now_() });
  return token;
}
function findValidToken_(token) {
  const t = readAll_('Tokens').find(x => x.token === String(token || ''));
  if (!t) throw new AppError('This link is not valid. Ask the admin to resend your invite.');
  if (String(t.used) === 'true') throw new AppError('This link has already been used. Sign in, or use "Forgot password".');
  if (new Date(t.expiresAt) < new Date()) throw new AppError('This link has expired. Use "Forgot password" on the sign-in page to get a new one.');
  return t;
}
function pruneSessions_() {
  if (Math.random() > 0.1) return;
  const now = new Date();
  deleteWhere_('Sessions', r => new Date(r.expiresAt) < now);
}
function hash_(password, salt) {
  let h = salt + '|' + password;
  for (let i = 0; i < CONFIG.HASH_ROUNDS; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + salt, Utilities.Charset.UTF_8));
  }
  return h;
}
function publicUser_(u) {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role, status: u.status,
    createdAt: u.createdAt, activatedAt: u.activatedAt || '', lastLogin: u.lastLogin || '' };
}
function cleanRecord_(r) {
  const o = {};
  SHEETS.FarmerRecords.forEach(h => { o[h] = r[h] === undefined ? '' : r[h]; });
  return o;
}
function appUrl_() {
  return (PropertiesService.getScriptProperties().getProperty('APP_URL') || CONFIG.APP_URL).replace(/\/+$/, '');
}
function uid_(prefix) {
  return prefix + '-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 6).toUpperCase();
}
function normEmail_(e) { return String(e || '').trim().toLowerCase(); }
function now_() { return new Date().toISOString(); }
function esc_(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
