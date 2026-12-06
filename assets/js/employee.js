/* Uzhavar Choice — Field employee app */
(function () {
  'use strict';
  const S = UC.guard('employee');
  if (!S) return;
  const { $, $$, icon, esc, toast, setBusy, fmtDate, ago, num, greeting, today, NEEDS, store } = UC;

  const state = { records: [], loaded: false };
  const DRAFT = 'uc_draft_' + S.user.id;
  let ui, rerender;

  const pending = () => API.outbox.list().map(o => Object.assign({}, o.payload, { id: o.id, _pending: true, _error: o.error, employeeName: S.user.name, employeeEmail: S.user.email, employeeId: S.user.id }));
  const all = () => state.records.concat(pending());

  document.addEventListener('DOMContentLoaded', () => {
    ui = UC.shell({
      role: 'employee', user: S.user, bottom: ['dashboard', 'farmer', 'tracker'],
      nav: [
        { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'grid', href: '#/dashboard' },
        { id: 'farmer', label: 'Farmer Details', short: 'Add visit', icon: 'sprout', href: '#/farmer' },
        { id: 'tracker', label: 'Farmer Tracker', short: 'Tracker', icon: 'history', href: '#/tracker', count: true },
      ],
    });
    UC.demoBanner();
    ui.onRefresh(async () => { const b = $('#refreshBtn'); setBusy(b, true); await sync(); await load(); setBusy(b, false); rerender(); toast('Up to date', 'Your latest submissions are loaded.', 'info', 2200); });
    W.skeleton(ui.view);
    load().then(() => {
      rerender = UC.router({ dashboard, farmer, tracker }, 'dashboard');
      sync().then(n => { if (n) { load().then(() => rerender()); } });
    });
    addEventListener('online', () => sync().then(n => { if (n) load().then(() => rerender()); }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && state.loaded && Date.now() - state.at > 60000 && location.hash.indexOf('farmer') < 0) load().then(() => rerender && rerender()); });
  });

  async function load() {
    try {
      state.records = await API.call('emp.records', {}, S.token);
      state.loaded = true; state.at = Date.now();
    } catch (e) { if (e.code !== 'AUTH') toast('Could not load your records', e.message + (API.outbox.list().length ? '' : ''), 'error'); }
    ui.setCount('tracker', all().length);
  }
  async function sync() {
    const before = API.outbox.list().length;
    if (!before || !navigator.onLine) return 0;
    const r = await API.outbox.flush(S.token);
    if (r.sent) toast('Synced', r.sent + ' saved visit' + (r.sent > 1 ? 's' : '') + ' uploaded to the sheet.');
    ui.setCount('tracker', all().length);
    return r.sent;
  }

  /* ------------------------------ DASHBOARD ------------------------------ */
  function dashboard() {
    ui.setActive('dashboard'); ui.setTitle('Dashboard', [{ label: 'Field' }]);
    const R = all();
    const t = today();
    const acres = R.reduce((s, r) => s + num(r.area), 0);
    const upcoming = R.filter(r => r.nextVisit && String(r.nextVisit) >= t).sort((a, b) => String(a.nextVisit).localeCompare(String(b.nextVisit))).slice(0, 5);
    const overdue = R.filter(r => W.inRange(r, 'overdue')).length;
    const pend = pending();
    const d = new Date();
    ui.view.innerHTML =
      '<div class="greet"><div><h2>' + greeting() + ', ' + esc(S.user.name.split(' ')[0]) + ' <span class="wave">🌾</span></h2><p>' + d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ready for today\'s field visits?</p></div></div>' +
      (pend.length ? '<a class="glass cta-banner" href="#/tracker" style="background:linear-gradient(120deg,rgba(95,211,198,.18),rgba(10,28,18,.5))"><span class="big-ic" style="color:var(--sky);background:rgba(95,211,198,.15)">' + icon('cloudOff') + '</span><span class="grow-1"><h3>' + pend.length + ' visit' + (pend.length > 1 ? 's' : '') + ' waiting to sync</h3><p>Saved on this device. They upload automatically when you are back online.</p></span></a>' : '') +
      '<section class="glass cta-banner"><span class="big-ic">' + icon('sprout') + '</span><div class="grow-1"><h3>Log a farmer visit</h3><p>Name, crop, needs and exact GPS location — takes under a minute.</p></div><a class="btn btn-primary" href="#/farmer">' + icon('plus') + 'Enter farmer details</a></section>' +
      '<div class="kpis six">' + [
        { label: 'My farmer visits', value: R.length, sub: 'All time', icon: 'clipboard', href: '#/tracker' },
        { label: "Today's visits", value: R.filter(r => W.inRange(r, 'today')).length, sub: fmtDate(t), icon: 'sun', color: 'var(--sky)', href: '#/tracker?range=today' },
        { label: 'This month', value: R.filter(r => W.inRange(r, 'month')).length, sub: d.toLocaleDateString('en-IN', { month: 'long' }), icon: 'trend', href: '#/tracker?range=month' },
        { label: 'Follow-ups due', value: R.filter(r => W.inRange(r, 'followup')).length, sub: 'Next 7 days', icon: 'calendar', color: 'var(--soil)', href: '#/tracker?range=followup' },
        { label: 'Overdue follow-ups', value: overdue, sub: 'Next visit date passed', icon: 'alert', color: 'var(--rose)', href: '#/tracker?range=overdue' },
        { label: 'Acres covered', value: +acres.toFixed(1), dec: 1, suffix: 'ac', sub: 'Farm area visited', icon: 'area', color: 'var(--sun)', href: '#/tracker' },
      ].map(W.kpi).join('') + '</div>' +
      '<div class="grid-2">' +
      '<section class="panel glass chart"><div class="panel-head"><div><h3>' + icon('trend') + 'My visits — last 14 days</h3><p>Tap a bar to see that day</p></div></div>' + W.bars(R, 14, day => '#/tracker?date=' + day) + '</section>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('sprout') + 'Needs I recorded</h3><p>Tap to filter your tracker</p></div></div>' + W.needs(R, k => '#/tracker?need=' + k) + '</section></div>' +
      '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('calendar') + 'Upcoming follow-up visits</h3><p>Farmers you planned to visit again</p></div><a class="btn btn-sm" href="#/tracker?range=followup">See all</a></div>' +
      (upcoming.length ? '<div class="list" id="up">' + upcoming.map((r, i) => '<button class="li" data-id="' + esc(r.id) + '" style="animation-delay:' + i * .06 + 's"><span class="ic">' + icon('calendar') + '</span><span class="meta"><b>' + esc(r.farmerName) + ' · ' + esc(r.village) + '</b><small>' + esc(r.crop) + ' · ' + esc(r.phone) + '</small></span><span class="end"><b>' + fmtDate(r.nextVisit).slice(0, 6) + '</b><br>' + (r.nextVisit === t ? 'today' : '') + '</span></button>').join('') + '</div>'
        : '<div class="empty"><div class="em-ic">' + icon('calendar') + '</div><b>No follow-ups planned</b><p>Add a "Next visit date" when you submit farmer details.</p></div>') + '</section>';
    W.animateCounts(ui.view);
    const up = $('#up');
    if (up) up.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) W.recordModal(all().find(r => String(r.id) === b.dataset.id), { onDiscard: discard }); });
  }

  /* ------------------------------ FARMER DETAILS FORM ------------------------------ */
  let geoJob = null;
  function farmer() {
    ui.setActive('farmer'); ui.setTitle('Farmer Details', [{ label: 'Field', href: '#/dashboard' }]);
    const draft = store.get(DRAFT, {});
    const f = (id, label, ic, attrs, full) => '<div class="field' + (full ? ' full' : '') + '"><label for="' + id + '">' + label + '</label><div class="input-wrap">' + icon(ic) + '<input class="input" id="' + id + '" name="' + id + '" ' + attrs + '></div></div>';
    ui.view.innerHTML =
      '<section class="form-card glass" style="margin:0 auto"><div class="panel-head"><div><h3>' + icon('sprout') + 'Enter farmer details</h3><p>Logged as <b>' + esc(S.user.name) + '</b> · ' + esc(S.user.email) + '</p></div></div>' +
      '<form id="ff" class="form-grid" novalidate autocomplete="off">' +
      '<div class="form-section"><span class="num">1</span>Farmer</div>' +
      f('farmerName', 'Farmer name', 'user', 'placeholder="Enter farmer name" required maxlength="100"') +
      f('phone', 'Phone', 'phone', 'type="tel" inputmode="numeric" placeholder="10-digit mobile number" required maxlength="14"') +
      f('village', 'Village', 'home', 'placeholder="Enter village name" required maxlength="100"') +
      f('visitDate', "Today's date", 'calendar', 'type="date" required') +
      '<div class="form-section"><span class="num">2</span>Farm</div>' +
      f('crop', 'Crop', 'wheat', 'placeholder="e.g. Paddy, Sugarcane" required maxlength="100" list="cropList"') +
      f('area', 'Area <span class="opt">(acres)</span>', 'area', 'inputmode="decimal" placeholder="e.g. 2.5" required maxlength="20"') +
      '<datalist id="cropList">' + ['Paddy', 'Sugarcane', 'Groundnut', 'Maize', 'Banana', 'Cotton', 'Black gram', 'Green gram', 'Tapioca', 'Coconut', 'Turmeric', 'Vegetables'].map(c => '<option value="' + c + '">').join('') + '</datalist>' +
      '<div class="form-section"><span class="num">3</span>Farmer needs</div>' +
      '<div class="full needs-grid">' + NEEDS.map(n => '<div class="need"><input type="checkbox" id="n_' + n.key + '" name="' + n.key + '"><label for="n_' + n.key + '"><span class="tick">' + icon('check') + '</span><span class="ni">' + icon(n.icon) + '</span>' + n.label + '</label></div>').join('') + '</div>' +
      '<div class="form-section"><span class="num">4</span>Location</div>' +
      '<div class="full loc-box" id="locBox"><div class="loc-row"><span class="radar">' + icon('crosshair') + '</span><div class="loc-info"><b id="locTitle">Location not captured</b><small id="locSub">Stand at the farm and tap Capture. Turn ON GPS for best accuracy.</small><div class="acc-meter"><span id="accBar"></span></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-soil" id="locBtn">' + icon('crosshair') + '<span class="label">Capture location</span></button><button type="button" class="btn" id="locUse" hidden>' + icon('check') + '<span class="label">Use this</span></button></div></div>' +
      '<div class="loc-map" id="locMap" hidden></div><div class="loc-addr" id="locAddr" hidden></div></div>' +
      '<div class="form-section"><span class="num">5</span>Follow-up <span class="opt" style="text-transform:none;letter-spacing:0;color:var(--faint);font-weight:600">(optional)</span></div>' +
      f('nextVisit', 'Next visit date', 'calendar', 'type="date"') +
      '<div class="field full"><label for="others">Others <span class="opt">(notes)</span></label><textarea class="input" id="others" name="others" maxlength="1000" placeholder="Additional details about the farmer or field observations"></textarea></div>' +
      '<div class="err-msg full" id="ffErr" role="alert"></div>' +
      '</form><div class="form-actions"><span class="draft-note" id="draftNote"></span><button type="button" class="btn" id="clearBtn">' + icon('x') + '<span class="label">Clear</span></button>' +
      '<button type="submit" form="ff" class="btn btn-primary" id="submitBtn" style="min-width:180px">' + icon('send') + '<span class="label">Submit visit</span></button></div></section>';

    const form = $('#ff');
    const loc = { lat: '', lng: '', accuracy: '', address: '' };
    // restore draft
    ['farmerName', 'phone', 'village', 'crop', 'area', 'nextVisit', 'others'].forEach(k => { if (draft[k]) form.elements[k].value = draft[k]; });
    NEEDS.forEach(n => { form.elements[n.key].checked = !!draft[n.key]; });
    form.elements.visitDate.value = today();
    form.elements.visitDate.max = today();
    form.elements.nextVisit.min = today();
    if (draft.loc && draft.loc.lat && Date.now() - (draft.loc.at || 0) < 30 * 60000) { Object.assign(loc, draft.loc); showLoc(loc, true); }
    if (Object.keys(draft).some(k => draft[k] && k !== 'loc')) $('#draftNote').innerHTML = icon('clock') + 'Draft restored';

    const saveDraft = () => {
      const d = {}; ['farmerName', 'phone', 'village', 'crop', 'area', 'nextVisit', 'others'].forEach(k => { d[k] = form.elements[k].value; });
      NEEDS.forEach(n => { d[n.key] = form.elements[n.key].checked; });
      if (loc.lat) d.loc = Object.assign({ at: Date.now() }, loc);
      store.set(DRAFT, d); $('#draftNote').innerHTML = icon('check') + 'Draft saved on this device';
    };
    let dt; form.addEventListener('input', () => { clearTimeout(dt); dt = setTimeout(saveDraft, 500); });
    form.addEventListener('change', saveDraft);
    form.elements.phone.addEventListener('input', e => { e.target.value = e.target.value.replace(/[^\d+ ]/g, ''); });
    form.elements.area.addEventListener('input', e => { e.target.value = e.target.value.replace(/[^\d.]/g, ''); });

    // ---- location ----
    function showLoc(fix, restored) {
      const q = Geo.quality(+fix.accuracy);
      const box = $('#locBox');
      box.classList.remove('busy', 'good', 'weak'); box.classList.add(q.cls);
      $('#locTitle').innerHTML = '<span class="loc-coords">' + fix.lat + ', ' + fix.lng + '</span>';
      $('#locSub').innerHTML = '±' + fix.accuracy + ' m · <b style="color:' + (q.cls === 'good' ? 'var(--leaf)' : 'var(--sun)') + '">' + q.label + '</b>' + (restored ? ' · from draft' : '') +
        (+fix.accuracy > 60 ? '<br>Tip: turn ON GPS / Location, step into the open and tap Capture again.' : '');
      $('#accBar').style.width = q.pct + '%';
      const map = $('#locMap'); map.hidden = false;
      map.innerHTML = '<iframe title="Captured location map" loading="lazy" src="' + Geo.embedMap(+fix.lat, +fix.lng) + '"></iframe><span class="pin">' + icon('pin') + '</span>';
      $('#locBtn').querySelector('.label').textContent = 'Capture again';
      if (fix.address) { $('#locAddr').hidden = false; $('#locAddr').innerHTML = icon('pin') + '<span>' + esc(fix.address) + '</span>'; }
    }
    $('#locBtn').addEventListener('click', async () => {
      if (geoJob) return;
      const box = $('#locBox'), btn = $('#locBtn');
      box.classList.remove('good', 'weak'); box.classList.add('busy');
      $('#locTitle').textContent = 'Finding your exact location…';
      $('#locSub').textContent = 'Getting GPS satellites — keep the phone still, this can take 5-20 seconds.';
      $('#accBar').style.width = '4%';
      setBusy(btn, true); $('#locUse').hidden = true;
      const perm = await Geo.permissionState();
      if (perm === 'denied') { geoFail(Geo.why({ code: 1 })); return; }
      geoJob = Geo.capture({
        target: 15, maxWait: 25000,
        onProgress: (fix, n) => {
          const q = Geo.quality(fix.accuracy);
          $('#locTitle').innerHTML = 'Improving accuracy… <span class="loc-coords">±' + fix.accuracy + ' m</span>';
          $('#locSub').textContent = 'Reading ' + n + ' · ' + q.label + (fix.accuracy > 25 ? ' — waiting for a sharper GPS fix' : ' — almost done');
          $('#accBar').style.width = q.pct + '%';
          $('#locUse').hidden = false;
        },
      });
      try {
        const fix = await geoJob.promise;
        Object.assign(loc, { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy, address: '' });
        showLoc(loc); saveDraft();
        if (fix.accuracy > 60) toast('Low GPS accuracy', 'Captured ±' + fix.accuracy + ' m. For a sharper fix turn ON GPS and capture outdoors.', 'warn');
        Geo.reverse(fix.lat, fix.lng).then(a => {
          if (loc.lat !== fix.lat) return;
          loc.address = a.address;
          if (a.address) { $('#locAddr').hidden = false; $('#locAddr').innerHTML = icon('pin') + '<span>' + esc(a.address) + '</span>'; }
          if (a.village && !form.elements.village.value.trim()) { form.elements.village.value = a.village; toast('Village filled', esc(a.village) + ' — from your location. Edit if needed.', 'info', 3000); }
          saveDraft();
        });
      } catch (e) { geoFail(e.message); }
      geoJob = null; setBusy(btn, false); $('#locUse').hidden = true; box.classList.remove('busy');
    });
    $('#locUse').addEventListener('click', () => { if (geoJob) geoJob.stop(); });
    function geoFail(msg) {
      geoJob = null; const box = $('#locBox'); box.classList.remove('busy'); box.classList.add('weak');
      $('#locTitle').textContent = 'Location not captured';
      $('#locSub').textContent = msg; $('#accBar').style.width = '0';
      setBusy($('#locBtn'), false); $('#locUse').hidden = true;
      toast('Location problem', esc(msg), 'error', 8000);
    }

    $('#clearBtn').addEventListener('click', async () => {
      if (!await UC.confirmBox('Clear the form?', 'All entered details and the captured location will be removed.', 'Clear', true)) return;
      store.del(DRAFT); farmer();
    });

    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const err = $('#ffErr'); err.textContent = '';
      $$('.input.invalid', form).forEach(i => i.classList.remove('invalid'));
      const E = form.elements; const bad = (el, msg) => { el.classList.add('invalid'); el.focus(); err.textContent = msg; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      if (!E.farmerName.value.trim()) return bad(E.farmerName, 'Enter the farmer name.');
      const ph = E.phone.value.replace(/[^\d+]/g, '');
      if (!/^\+?\d{10,13}$/.test(ph)) return bad(E.phone, 'Enter a valid 10-digit phone number.');
      if (!E.village.value.trim()) return bad(E.village, 'Enter the village.');
      if (!E.visitDate.value) return bad(E.visitDate, 'Pick the visit date.');
      if (!E.crop.value.trim()) return bad(E.crop, 'Enter the crop.');
      if (!(num(E.area.value) > 0)) return bad(E.area, 'Enter the area in acres.');
      if (!loc.lat) { err.textContent = 'Capture the farm location before submitting.'; $('#locBox').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#locBtn').classList.add('invalid'); setTimeout(() => $('#locBtn').classList.remove('invalid'), 600); return; }
      if (E.nextVisit.value && E.nextVisit.value < E.visitDate.value) return bad(E.nextVisit, 'Next visit date must be after the visit date.');

      const payload = {
        farmerName: E.farmerName.value.trim(), phone: ph, village: E.village.value.trim(), visitDate: E.visitDate.value,
        crop: E.crop.value.trim(), area: E.area.value.trim(), latitude: String(loc.lat), longitude: String(loc.lng), accuracy: String(loc.accuracy), address: loc.address || '',
        nextVisit: E.nextVisit.value, others: E.others.value.trim(),
      };
      NEEDS.forEach(n => { payload[n.key] = E[n.key].checked; });
      const b = $('#submitBtn'); setBusy(b, true);
      const done = (offline) => {
        store.del(DRAFT); UC.successBurst(); ui.setCount('tracker', all().length);
        toast(offline ? 'Saved on this device' : 'Farmer details submitted', offline ? 'No internet right now — it will upload automatically when you are back online.' : esc(payload.farmerName) + ' · ' + esc(payload.village) + ' is now visible to the admin.', offline ? 'warn' : 'success');
        ui.view.innerHTML = '<section class="form-card glass invite-sent" style="margin:0 auto;max-width:560px"><div class="envelope">' + icon(offline ? 'cloudOff' : 'check') + '</div>' +
          '<h3 style="font-family:var(--display);font-size:26px;margin:0 0 6px">' + (offline ? 'Saved offline' : 'Visit recorded!') + '</h3><p class="hint" style="font-size:14px">' + esc(payload.farmerName) + ' · ' + esc(payload.village) + ' · ' + esc(payload.crop) + ' (' + esc(payload.area) + ' ac)</p>' +
          '<div class="form-actions" style="justify-content:center"><a class="btn" href="#/tracker">' + icon('history') + 'Open tracker</a><a class="btn btn-primary" href="#/farmer" id="another">' + icon('plus') + 'Add another farmer</a></div></section>';
        $('#another').addEventListener('click', e => { e.preventDefault(); farmer(); });
      };
      if (!navigator.onLine) { API.outbox.add({ id: 'LOCAL-' + Date.now(), payload, at: Date.now() }); done(true); return; }
      try {
        const rec = await API.call('emp.submit', payload, S.token);
        state.records.push(rec); done(false);
      } catch (e) {
        if (e.code === 'NETWORK') { API.outbox.add({ id: 'LOCAL-' + Date.now(), payload, at: Date.now() }); done(true); }
        else { setBusy(b, false); err.textContent = e.message; toast('Not submitted', esc(e.message), 'error'); }
      }
    });
  }

  /* ------------------------------ TRACKER ------------------------------ */
  function tracker(_, q) {
    ui.setActive('tracker'); ui.setTitle('Farmer Tracker', [{ label: 'Field', href: '#/dashboard' }]);
    const R = all();
    ui.view.innerHTML = '<section class="panel glass"><div class="panel-head"><div><h3>' + icon('history') + 'My submitted farmer details</h3><p>' + R.length + ' visits · tap a row for full details and map</p></div><a class="btn btn-sm btn-primary" href="#/farmer">' + icon('plus') + '<span class="label">New visit</span></a></div><div id="recs"></div></section>';
    W.recordsView($('#recs'), {
      records: R, q, base: 'tracker', exportName: S.user.name, exportTitle: 'Employee: ' + S.user.name + ' (' + S.user.email + ')', onDiscard: discard,
      emptyText: 'Your submitted farmer visits will appear here.', emptyCta: '<a class="btn btn-primary" href="#/farmer">' + icon('plus') + 'Enter farmer details</a>',
    });
  }

  async function discard(r) {
    if (!await UC.confirmBox('Discard this unsynced visit?', 'It was never uploaded. ' + (r._error ? 'Reason: ' + esc(r._error) : '') + ' This cannot be undone.', 'Discard', true)) return;
    API.outbox.set(API.outbox.list().filter(o => o.id !== r.id));
    ui.setCount('tracker', all().length); rerender();
  }
})();
