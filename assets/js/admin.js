/* Uzhavar Choice — Admin console */
(function () {
  'use strict';
  const S = UC.guard('admin');
  if (!S) return;
  const { $, icon, esc, toast, setBusy, fmtDate, ago, initials, num, isYes, greeting, today } = UC;

  const state = { employees: [], records: [], loaded: false };
  let ui, rerender;

  document.addEventListener('DOMContentLoaded', () => {
    ui = UC.shell({
      role: 'admin', user: S.user, bottom: ['dashboard', 'add-employee', 'employees', 'records'],
      nav: [
        { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'grid', href: '#/dashboard' },
        { id: 'add-employee', label: 'Add Employee', short: 'Add', icon: 'userPlus', href: '#/add-employee' },
        { id: 'employees', label: 'Employees', short: 'Team', icon: 'users', href: '#/employees', count: true },
        { id: 'records', label: 'Farmer Records', short: 'Records', icon: 'clipboard', href: '#/records', count: true },
      ],
    });
    UC.demoBanner();
    ui.onRefresh(async () => { const b = $('#refreshBtn'); setBusy(b, true); await load(); setBusy(b, false); rerender(); toast('Up to date', 'Latest data loaded from the sheet.', 'info', 2200); });
    W.skeleton(ui.view);
    load().then(() => {
      rerender = UC.router({ dashboard, 'add-employee': addEmployee, employees, employee, records }, 'dashboard');
    });
    // refresh when the app comes back to the foreground
    document.addEventListener('visibilitychange', () => { if (!document.hidden && state.loaded && Date.now() - state.at > 60000) load().then(() => rerender && rerender()); });
  });

  async function load() {
    try {
      const [emps, recs] = await Promise.all([API.call('admin.employees', {}, S.token), API.call('admin.records', {}, S.token)]);
      state.employees = emps; state.records = recs; state.loaded = true; state.at = Date.now();
      ui.setCount('employees', emps.length); ui.setCount('records', recs.length);
    } catch (e) {
      if (e.code !== 'AUTH') toast('Could not load data', e.message, 'error');
    }
  }
  const empById = id => state.employees.find(e => e.id === id);
  const statusPill = s => '<span class="pill ' + esc(s) + '">' + (s === 'active' ? 'Active' : s === 'invited' ? 'Invite pending' : 'Disabled') + '</span>';

  /* ------------------------------ DASHBOARD ------------------------------ */
  function dashboard() {
    ui.setActive('dashboard'); ui.setTitle('Dashboard', [{ label: 'Admin' }]);
    const R = state.records, E = state.employees;
    const t = today();
    const active = E.filter(e => e.status === 'active').length;
    const invited = E.filter(e => e.status === 'invited').length;
    const todayN = R.filter(r => W.inRange(r, 'today')).length;
    const monthN = R.filter(r => W.inRange(r, 'month')).length;
    const fu = R.filter(r => W.inRange(r, 'followup')).length;
    const acres = R.reduce((s, r) => s + num(r.area), 0);
    const villages = new Set(R.map(r => String(r.village).trim().toLowerCase()).filter(Boolean)).size;
    const monthByEmp = {};
    R.filter(r => W.inRange(r, 'month')).forEach(r => { monthByEmp[r.employeeId] = (monthByEmp[r.employeeId] || 0) + 1; });
    const top = Object.entries(monthByEmp).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const recent = R.slice().sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt))).slice(0, 6);
    const d = new Date();

    ui.view.innerHTML =
      '<div class="greet"><div><h2>' + greeting() + ', ' + esc(S.user.name.split(' ')[0]) + ' <span class="wave">👋</span></h2><p>' + d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · here is how the field team is doing.</p></div>' +
      '<a class="btn btn-primary" href="#/add-employee">' + icon('userPlus') + 'Add employee</a></div>' +
      '<div class="kpis">' + [
        { label: 'Field employees', value: E.length, sub: active + ' active · ' + invited + ' invited', icon: 'users', href: '#/employees' },
        { label: 'Pending invites', value: invited, sub: 'Not yet set a password', icon: 'mail', color: 'var(--sun)', href: '#/employees?status=invited' },
        { label: 'Farmer visits', value: R.length, sub: 'All time', icon: 'clipboard', href: '#/records' },
        { label: "Today's visits", value: todayN, sub: fmtDate(t), icon: 'sun', color: 'var(--sky)', href: '#/records?range=today' },
        { label: 'This month', value: monthN, sub: d.toLocaleDateString('en-IN', { month: 'long' }), icon: 'trend', href: '#/records?range=month' },
        { label: 'Follow-ups due', value: fu, sub: 'Next 7 days', icon: 'calendar', color: 'var(--soil)', href: '#/records?range=followup' },
        { label: 'Acres covered', value: +acres.toFixed(1), dec: 1, suffix: 'ac', sub: 'Total farm area visited', icon: 'area', color: 'var(--sun)', href: '#/records' },
        { label: 'Villages reached', value: villages, sub: 'Unique villages', icon: 'home', color: 'var(--sky)', href: '#/records' },
      ].map(W.kpi).join('') + '</div>' +
      '<div class="grid-2">' +
      '<section class="panel glass chart"><div class="panel-head"><div><h3>' + icon('trend') + 'Visits — last 14 days</h3><p>Tap a bar to see that day\'s visits</p></div><a class="btn btn-sm" href="#/records">View all</a></div>' + W.bars(R, 14, day => '#/records?date=' + day) + '</section>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('sprout') + 'What farmers need</h3><p>Share of visits requesting each item</p></div></div>' + W.needs(R, k => '#/records?need=' + k) + '</section>' +
      '</div><div class="grid-2 even">' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('users') + 'Top field employees</h3><p>Visits this month</p></div><a class="btn btn-sm" href="#/employees">Team</a></div>' +
      (top.length ? '<div class="list">' + top.map(([id, n], i) => { const e = empById(id) || { name: (R.find(r => r.employeeId === id) || {}).employeeName || id, email: '' }; return '<a class="li" href="#/employee/' + encodeURIComponent(id) + '" style="animation-delay:' + i * .06 + 's"><span class="rank r' + (i + 1) + '">' + (i + 1) + '</span><span class="avatar">' + esc(initials(e.name)) + '</span><span class="meta"><b>' + esc(e.name) + '</b><small>' + esc(e.email) + '</small></span><span class="end"><b>' + n + '</b><br>visits</span></a>'; }).join('') + '</div>'
        : empty('users', 'No visits this month yet', 'Rankings appear once employees submit farmer details.')) + '</section>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('clock') + 'Recent submissions</h3><p>Latest farmer details from the field</p></div><a class="btn btn-sm" href="#/records">All records</a></div>' +
      (recent.length ? '<div class="list" id="recent">' + recent.map((r, i) => '<button class="li" data-id="' + esc(r.id) + '" style="animation-delay:' + i * .06 + 's"><span class="ic">' + icon('leaf') + '</span><span class="meta"><b>' + esc(r.farmerName) + ' · ' + esc(r.village) + '</b><small>' + esc(r.crop) + ' · ' + esc(r.area) + ' ac · by ' + esc(r.employeeName) + '</small></span><span class="end">' + ago(r.submittedAt) + '</span></button>').join('') + '</div>'
        : empty('clipboard', 'No submissions yet', 'Add employees and they can start logging farmer visits.')) + '</section></div>';
    W.animateCounts(ui.view);
    const rc = $('#recent');
    if (rc) rc.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) W.recordModal(state.records.find(r => r.id === b.dataset.id), { showEmployee: true, onDelete: deleteRecord }); });
  }
  const empty = (ic, t, p) => '<div class="empty"><div class="em-ic">' + icon(ic) + '</div><b>' + t + '</b><p>' + p + '</p></div>';

  /* ------------------------------ ADD EMPLOYEE ------------------------------ */
  function addEmployee() {
    ui.setActive('add-employee'); ui.setTitle('Add Employee', [{ label: 'Admin', href: '#/dashboard' }, { label: 'Employees', href: '#/employees' }]);
    const recentInv = state.employees.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
    ui.view.innerHTML =
      '<div class="grid-2">' +
      '<section class="form-card glass" id="addCard"><div class="panel-head"><div><h3>' + icon('userPlus') + 'New field employee</h3><p>Enter their name and mail ID to generate a one-time link to set their password.</p></div></div>' +
      '<form id="addForm" class="form-grid" novalidate>' +
      '<div class="field full"><label for="eName">Employee name</label><div class="input-wrap">' + icon('user') + '<input class="input" id="eName" autocomplete="off" placeholder="e.g. Sugavanam K" required></div></div>' +
      '<div class="field full"><label for="eMail">Mail ID <span class="opt">(username)</span></label><div class="input-wrap">' + icon('mail') + '<input class="input" id="eMail" type="email" autocomplete="off" inputmode="email" placeholder="employee@gmail.com" required></div></div>' +
      '<div class="field full"><label for="ePhone">Phone <span class="opt">(optional)</span></label><div class="input-wrap">' + icon('phone') + '<input class="input" id="ePhone" type="tel" inputmode="tel" placeholder="98765 43210"></div></div>' +
      '<div class="err-msg full" id="addErr" role="alert"></div>' +
      '<div class="full"><button class="btn btn-primary btn-block" id="addBtn" style="height:50px">' + icon('link') + '<span class="label">Add employee & get link</span></button></div></form></section>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('info') + 'How it works</h3></div></div><div class="list">' +
      [['userPlus', 'You add the employee', 'Name and mail ID are saved in the database.'], ['link', 'Get the set-password link', 'A one-time link (valid 72 hours) appears right on screen.'], ['lock', 'They set a password', 'Share the link with them to activate and sign in.']]
        .map((s, i) => '<div class="li" style="animation-delay:' + i * .08 + 's"><span class="ic">' + icon(s[0]) + '</span><span class="meta" style="white-space:normal"><b>' + (i + 1) + '. ' + s[1] + '</b><small style="white-space:normal">' + s[2] + '</small></span></div>').join('') + '</div>' +
      (recentInv.length ? '<div class="panel-head" style="margin-top:20px"><div><h3>' + icon('clock') + 'Recently added</h3></div></div><div class="list">' + recentInv.map(e => '<a class="li" href="#/employee/' + encodeURIComponent(e.id) + '"><span class="avatar">' + esc(initials(e.name)) + '</span><span class="meta"><b>' + esc(e.name) + '</b><small>' + esc(e.email) + '</small></span>' + statusPill(e.status) + '</a>').join('') + '</div>' : '') +
      '</section></div>';
    $('#eName').focus();
    $('#addForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      const n = $('#eName'), m = $('#eMail'), err = $('#addErr'); err.textContent = '';
      [n, m].forEach(x => x.classList.remove('invalid'));
      if (n.value.trim().length < 2) { n.classList.add('invalid'); err.textContent = 'Enter the employee name.'; n.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim())) { m.classList.add('invalid'); err.textContent = 'Enter a valid mail ID.'; m.focus(); return; }
      if (state.employees.some(e => e.email === m.value.trim().toLowerCase())) { m.classList.add('invalid'); err.textContent = 'This mail ID is already added.'; return; }
      const b = $('#addBtn'); setBusy(b, true);
      try {
        const emp = await API.call('admin.addEmployee', { name: n.value.trim(), email: m.value.trim(), phone: $('#ePhone').value.trim() }, S.token);
        const link = emp.demoLink; delete emp.demoLink;
        emp.records = 0; emp.lastSubmission = '';
        state.employees.push(emp); ui.setCount('employees', state.employees.length);
        UC.successBurst();
        $('#addCard').innerHTML = '<div class="invite-sent"><div class="envelope">' + icon('link') + '</div><h3 style="font-family:var(--display);font-size:24px;margin:0 0 6px">Employee added!</h3>' +
          '<p class="hint" style="font-size:14px">Share this one-time link with <b style="color:var(--leaf)">' + esc(emp.name) + '</b> (' + esc(emp.email) + ') so they can set their password:</p>' +
          (link ? '<div class="copy-link"><input class="input" readonly value="' + esc(link) + '"><button class="btn btn-sm" id="cp">' + icon('copy') + '</button></div>' : '') +
          '<div class="form-actions" style="justify-content:center">' +
          (link ? '<a class="btn btn-primary" href="' + esc(link) + '" target="_blank" rel="noopener">' + icon('external') + 'Open link</a>' : '') +
          '<a class="btn" href="#/employee/' + encodeURIComponent(emp.id) + '">' + icon('user') + 'View employee</a><button class="btn" id="again">' + icon('userPlus') + 'Add another</button></div></div>';
        $('#again').onclick = addEmployee;
        const cp = $('#cp'); if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(link); toast('Link copied', '', 'info', 1800); };
      } catch (e) { setBusy(b, false); err.textContent = e.message; }
    });
  }

  /* ------------------------------ EMPLOYEES LIST ------------------------------ */
  function employees(_, q) {
    ui.setActive('employees'); ui.setTitle('Employees', [{ label: 'Admin', href: '#/dashboard' }]);
    const st = { s: '', status: q.status || 'all' };
    const counts = { all: state.employees.length, active: 0, invited: 0, disabled: 0 };
    state.employees.forEach(e => { counts[e.status] = (counts[e.status] || 0) + 1; });
    ui.view.innerHTML =
      '<div class="toolbar"><div class="search input-wrap">' + icon('search') + '<input class="input" type="search" id="es" placeholder="Search name, mail ID, phone…"></div><span class="sp"></span><a class="btn btn-primary" href="#/add-employee">' + icon('userPlus') + '<span class="label">Add employee</span></a></div>' +
      '<div class="toolbar"><div class="chips" id="ec">' + [['all', 'All'], ['active', 'Active'], ['invited', 'Invite pending'], ['disabled', 'Disabled']].map(c => '<button class="chip' + (st.status === c[0] ? ' active' : '') + '" data-s="' + c[0] + '">' + c[1] + ' <span style="opacity:.6">' + (counts[c[0]] || 0) + '</span></button>').join('') + '</div></div>' +
      '<div id="eg"></div>';
    const render = () => {
      const s = st.s.toLowerCase();
      const list = state.employees.filter(e => (st.status === 'all' || e.status === st.status) && (!s || [e.name, e.email, e.phone].join(' ').toLowerCase().includes(s)))
        .sort((a, b) => b.records - a.records || a.name.localeCompare(b.name));
      if (!state.employees.length) { $('#eg').innerHTML = '<div class="glass empty"><div class="em-ic">' + icon('users') + '</div><b>No employees yet</b><p>Add your first field employee — they will get an invite mail.</p><a class="btn btn-primary" href="#/add-employee">' + icon('userPlus') + 'Add employee</a></div>'; return; }
      if (!list.length) { $('#eg').innerHTML = '<div class="glass empty"><div class="em-ic">' + icon('search') + '</div><b>No employees match</b><p>Try another search or filter.</p></div>'; return; }
      const month = {};
      state.records.filter(r => W.inRange(r, 'month')).forEach(r => { month[r.employeeId] = (month[r.employeeId] || 0) + 1; });
      $('#eg').innerHTML = '<div class="emp-grid">' + list.map((e, i) =>
        '<a class="emp-card glass" href="#/employee/' + encodeURIComponent(e.id) + '" style="animation-delay:' + Math.min(i, 12) * .05 + 's">' +
        '<div class="top"><span class="avatar">' + esc(initials(e.name)) + '</span><span class="meta"><b>' + esc(e.name) + '</b><small>' + esc(e.email) + '</small></span></div>' +
        '<div class="stats"><div class="stat"><b>' + (e.records || 0) + '</b><small>Total visits</small></div><div class="stat"><b>' + (month[e.id] || 0) + '</b><small>This month</small></div></div>' +
        '<div class="foot">' + statusPill(e.status) + '<span class="open">' + (e.lastSubmission ? 'Last ' + ago(e.lastSubmission) : 'Open') + icon('chevR') + '</span></div></a>').join('') + '</div>';
    };
    $('#es').addEventListener('input', e => { st.s = e.target.value; render(); });
    $('#ec').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; st.status = b.dataset.s; document.querySelectorAll('#ec .chip').forEach(c => c.classList.toggle('active', c === b)); render(); try { history.replaceState(null, '', '#/employees' + (st.status !== 'all' ? '?status=' + st.status : '')); } catch (x) { /* ignore */ } });
    render();
  }

  /* ------------------------------ EMPLOYEE DETAIL ------------------------------ */
  function employee(parts, q) {
    const id = decodeURIComponent(parts[0] || '');
    const e = empById(id);
    ui.setActive('employees');
    if (!e) { ui.setTitle('Employee', [{ label: 'Employees', href: '#/employees' }]); ui.view.innerHTML = '<div class="glass empty"><div class="em-ic">' + icon('user') + '</div><b>Employee not found</b><p>They may have been removed. Refresh to load the latest list.</p><a class="btn" href="#/employees">' + icon('arrowL') + 'Back to employees</a></div>'; return; }
    ui.setTitle(e.name, [{ label: 'Admin', href: '#/dashboard' }, { label: 'Employees', href: '#/employees' }]);
    const mine = state.records.filter(r => r.employeeId === id);
    const acres = mine.reduce((s, r) => s + num(r.area), 0);
    const base = 'employee/' + encodeURIComponent(id);
    ui.view.innerHTML =
      '<section class="profile-head glass"><span class="avatar lg">' + esc(initials(e.name)) + '</span><div class="meta"><h2>' + esc(e.name) + ' ' + statusPill(e.status) + '</h2>' +
      '<div class="contact"><span>' + icon('mail') + esc(e.email) + '</span>' + (e.phone ? '<span>' + icon('phone') + esc(e.phone) + '</span>' : '') + '<span>' + icon('clock') + 'Last sign-in ' + ago(e.lastLogin) + '</span></div></div>' +
      '<div class="acts">' + (e.status === 'invited' ? '<button class="btn" id="resend">' + icon('link') + '<span class="label">Get invite link</span></button>' : '') +
      (e.status === 'disabled' ? '<button class="btn" id="toggle">' + icon('check') + '<span class="label">Enable</span></button>' : '<button class="btn btn-danger" id="toggle">' + icon('ban') + '<span class="label">Disable</span></button>') +
      '<button class="btn btn-danger" id="delEmp">' + icon('trash') + '<span class="label">Delete</span></button>' +
      '<button class="btn btn-primary" id="dlAll">' + icon('download') + '<span class="label">Download Excel</span></button></div></section>' +
      '<div class="mini-kpis kpis">' + [
        { label: 'Total visits', value: mine.length, icon: 'clipboard', href: '#/' + base },
        { label: 'This month', value: mine.filter(r => W.inRange(r, 'month')).length, icon: 'trend', href: '#/' + base + '?range=month' },
        { label: 'Today', value: mine.filter(r => W.inRange(r, 'today')).length, icon: 'sun', color: 'var(--sky)', href: '#/' + base + '?range=today' },
        { label: 'Follow-ups due', value: mine.filter(r => W.inRange(r, 'followup')).length, icon: 'calendar', color: 'var(--soil)', href: '#/' + base + '?range=followup' },
      ].map(W.kpi).join('') + '</div>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('history') + 'Submitted farmer details</h3><p>' + mine.length + ' visits · ' + acres.toFixed(1) + ' acres · tap a row for full details</p></div></div><div id="recs"></div></section>';
    W.animateCounts(ui.view);
    W.recordsView($('#recs'), { records: mine, q, base, exportName: e.name, exportTitle: 'Employee: ' + e.name + ' (' + e.email + ')', onDelete: deleteRecord, emptyText: esc(e.name) + ' has not submitted any farmer details yet.' });
    $('#dlAll').onclick = async ev => {
      if (!mine.length) { toast('Nothing to download', esc(e.name) + ' has no records yet.', 'warn'); return; }
      const b = ev.currentTarget; setBusy(b, true);
      try { await Exporter.download(mine, { name: e.name, title: 'Employee: ' + e.name + ' (' + e.email + ')' }); toast('Excel downloaded', mine.length + ' records for ' + esc(e.name) + '.'); } catch (x) { toast('Download failed', x.message, 'error'); }
      setBusy(b, false);
    };
    const rs = $('#resend');
    if (rs) rs.onclick = async () => {
      setBusy(rs, true);
      try { const r = await API.call('admin.resendInvite', { id }, S.token); toast('New invite link', r.demoLink ? '<a href="' + r.demoLink + '">Open set-password link</a>' : 'Link generated.', 'info', 15000); } catch (x) { toast('Could not generate link', x.message, 'error'); }
      setBusy(rs, false);
    };
    $('#toggle').onclick = async ev => {
      const disabling = e.status !== 'disabled';
      if (disabling && !await UC.confirmBox('Disable ' + e.name + '?', 'They will be signed out and cannot sign in until you enable them again. Their records stay safe.', 'Disable', true)) return;
      const b = ev.currentTarget; setBusy(b, true);
      try { const r = await API.call('admin.setStatus', { id, status: disabling ? 'disabled' : 'enabled' }, S.token); e.status = r.status; toast(disabling ? 'Employee disabled' : 'Employee enabled', esc(e.name)); employee(parts, q); } catch (x) { setBusy(b, false); toast('Could not update', x.message, 'error'); }
    };
    $('#delEmp').onclick = async ev => {
      if (!await UC.confirmBox('Delete ' + e.name + '?', 'Their account and login access will be permanently removed.', 'Delete employee', true)) return;
      const b = ev.currentTarget; setBusy(b, true);
      try {
        await API.call('admin.deleteEmployee', { id }, S.token);
        state.employees = state.employees.filter(x => x.id !== id);
        ui.setCount('employees', state.employees.length);
        toast('Employee deleted', esc(e.name));
        location.hash = '#/employees';
      } catch (x) { setBusy(b, false); toast('Could not delete', x.message, 'error'); }
    };
  }

  /* ------------------------------ ALL RECORDS ------------------------------ */
  function records(_, q) {
    ui.setActive('records'); ui.setTitle('Farmer Records', [{ label: 'Admin', href: '#/dashboard' }]);
    ui.view.innerHTML = '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('clipboard') + 'All farmer visits</h3><p>Every submission from every employee · tap a row for details</p></div></div><div id="recs"></div></section>';
    W.recordsView($('#recs'), { records: state.records, q, base: 'records', showEmployee: true, employees: state.employees.slice().sort((a, b) => a.name.localeCompare(b.name)), exportName: 'All_Employees', exportTitle: 'All employees', onDelete: deleteRecord });
  }

  async function deleteRecord(r) {
    try {
      await API.call('admin.deleteRecord', { id: r.id }, S.token);
      state.records = state.records.filter(x => x.id !== r.id);
      const e = empById(r.employeeId); if (e) e.records = Math.max(0, (e.records || 1) - 1);
      ui.setCount('records', state.records.length);
      toast('Record deleted', esc(r.farmerName) + ' · ' + esc(r.village));
      rerender();
    } catch (x) { toast('Could not delete', x.message, 'error'); }
  }
})();
