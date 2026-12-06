/* Uzhavar Choice — shared dashboard widgets & records view */
(function () {
  'use strict';
  const { icon, esc, fmtDate, fmtDateTime, ymd, today, parseYmd, num, isYes, NEEDS, mapsLink, countUp, ago, MON } = UC;

  function kpi(o, i) {
    // o: {label, value, sub, icon, color, href, dec, suffix}
    return '<a class="kpi" href="' + o.href + '" style="--c:' + (o.color || 'var(--leaf)') + ';animation-delay:' + (i || 0) * 0.06 + 's" aria-label="' + esc(o.label) + ': ' + o.value + '">' +
      '<div class="k-top"><span class="k-ic">' + icon(o.icon) + '</span><span class="k-go">' + icon('arrowR') + '</span></div>' +
      '<div class="k-val"><span data-count="' + o.value + '" data-dec="' + (o.dec || 0) + '">0</span>' + (o.suffix ? '<small>' + o.suffix + '</small>' : '') + '</div>' +
      '<div class="k-lbl">' + esc(o.label) + '</div>' + (o.sub ? '<div class="k-sub">' + o.sub + '</div>' : '') + '</a>';
  }
  function animateCounts(root) {
    root.querySelectorAll('[data-count]').forEach(el => countUp(el, parseFloat(el.dataset.count) || 0, +el.dataset.dec || 0));
  }

  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  function inRange(r, range) {
    const t = today();
    const vd = String(r.visitDate || '').slice(0, 10);
    if (!range || range === 'all') return true;
    if (range === 'today') return vd === t;
    if (range === 'week') return vd >= ymd(addDays(new Date(), -6)) && vd <= t;
    if (range === 'month') return vd.slice(0, 7) === t.slice(0, 7);
    if (range === 'followup') { const n = String(r.nextVisit || '').slice(0, 10); return !!n && n >= t && n <= ymd(addDays(new Date(), 7)); }
    if (range === 'overdue') { const n = String(r.nextVisit || '').slice(0, 10); return !!n && n < t; }
    if (/^\d{4}-\d{2}-\d{2}$/.test(range)) return vd === range;
    return true;
  }
  const RANGES = [['all', 'All time'], ['today', 'Today'], ['week', 'Last 7 days'], ['month', 'This month'], ['followup', 'Follow-ups (7 days)'], ['overdue', 'Overdue follow-ups']];

  function bars(records, days, hrefFn) {
    const t = new Date(); const cols = [];
    for (let i = days - 1; i >= 0; i--) { const d = addDays(t, -i); cols.push(ymd(d)); }
    const counts = cols.map(c => records.filter(r => String(r.visitDate).slice(0, 10) === c).length);
    const max = Math.max(1, ...counts);
    return '<div class="bars">' + cols.map((c, i) => {
      const d = parseYmd(c); const h = Math.max(2, Math.round(counts[i] / max * 100));
      const lbl = i === cols.length - 1 ? 'Today' : (days > 10 ? d.getDate() : d.getDate() + ' ' + MON[d.getMonth()]);
      return '<a class="bar-col" href="' + hrefFn(c) + '" title="' + fmtDate(c) + ': ' + counts[i] + ' visit' + (counts[i] === 1 ? '' : 's') + '">' +
        '<div class="bar ' + (counts[i] ? '' : 'zero') + (i === cols.length - 1 ? ' today' : '') + '" style="height:' + h + '%;animation-delay:' + i * .04 + 's"><span class="tip' + (counts[i] ? ' show' : '') + '">' + (counts[i] || '') + '</span></div>' +
        '<span class="bl">' + lbl + '</span></a>';
    }).join('') + '</div>';
  }

  function needs(records, hrefFn) {
    const total = records.length || 1;
    const rows = NEEDS.map(n => ({ n, c: records.filter(r => isYes(r[n.key])).length })).sort((a, b) => b.c - a.c);
    const max = Math.max(1, ...rows.map(r => r.c));
    return '<div class="hbars">' + rows.map((r, i) =>
      '<a class="hbar" href="' + hrefFn(r.n.key) + '"><span class="hi">' + icon(r.n.icon) + '</span><span><span class="nm">' + r.n.label + '</span><span class="track"><span class="fill" style="width:' + (r.c / max * 100) + '%;animation-delay:' + i * .07 + 's"></span></span></span>' +
      '<span class="v">' + r.c + '<small>' + Math.round(r.c / total * 100) + '%</small></span></a>').join('') + '</div>';
  }

  function needTags(r, max) {
    const on = NEEDS.filter(n => isYes(r[n.key]));
    if (!on.length) return '<span class="muted">—</span>';
    const shown = on.slice(0, max || 7);
    return shown.map(n => '<span class="tag">' + icon(n.icon) + n.label + '</span>').join('') + (on.length > shown.length ? '<span class="tag">+' + (on.length - shown.length) + '</span>' : '');
  }

  function recordModal(r, opts) {
    opts = opts || {};
    const map = mapsLink(r);
    const d = (label, val, full) => '<div class="d' + (full ? ' full' : '') + '"><small>' + label + '</small><span>' + (val || '—') + '</span></div>';
    const m = UC.modal(
      '<div class="modal-head"><div><h3>' + esc(r.farmerName) + '</h3><p>' + esc(r.village) + ' · visited ' + fmtDate(r.visitDate) + (r._pending ? ' · <span class="pill pending">Waiting to sync</span>' : '') + '</p></div><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="detail-grid">' +
      d('Phone', r.phone ? '<a href="tel:' + esc(r.phone) + '">' + esc(r.phone) + '</a>' : '') + d('Crop', esc(r.crop)) +
      d('Area', esc(r.area) + (r.area ? ' acres' : '')) + d('Next visit', r.nextVisit ? fmtDate(r.nextVisit) : '') +
      d('Farmer needs', '<span class="chips" style="gap:5px">' + needTags(r) + '</span>', true) +
      d('Location', r.latitude ? '<span class="loc-coords">' + esc(r.latitude) + ', ' + esc(r.longitude) + '</span>' + (r.accuracy ? ' <span class="muted">±' + esc(r.accuracy) + ' m</span>' : '') + (map ? '<br><a href="' + map + '" target="_blank" rel="noopener">' + icon('ext') + ' Open in Google Maps</a>' : '') : '', true) +
      (r.address ? d('Address', esc(r.address), true) : '') +
      (r.others ? d('Notes', esc(r.others), true) : '') +
      (opts.showEmployee ? d('Employee', esc(r.employeeName) + '<br><span class="muted">' + esc(r.employeeEmail) + '</span>') : '') +
      d('Submitted', r._pending ? 'Not yet — saved on this device' : fmtDateTime(r.submittedAt)) +
      '</div>' +
      (opts.onDelete || opts.onDiscard ? '<div class="form-actions">' + (opts.onDelete ? '<button class="btn btn-danger" data-del>' + icon('trash') + 'Delete record</button>' : '') + (opts.onDiscard ? '<button class="btn btn-danger" data-discard>' + icon('trash') + 'Discard unsynced visit</button>' : '') + '</div>' : ''),
      { wide: true, noFocus: true });
    const del = m.el.querySelector('[data-del]');
    if (del) del.onclick = async () => { if (await UC.confirmBox('Delete this record?', 'The visit for <b>' + esc(r.farmerName) + '</b> will be removed from the Google Sheet. This cannot be undone.', 'Delete', true)) { m.close(); opts.onDelete(r); } };
    const dis = m.el.querySelector('[data-discard]');
    if (dis) dis.onclick = () => { m.close(); opts.onDiscard(r); };
  }

  /**
   * Records view with filters, table, Excel download.
   * opts: { records, q, base (hash path), showEmployee, employees, exportName, exportTitle, onDelete, onDiscard, emptyCta }
   */
  function recordsView(container, opts) {
    const q = opts.q || {};
    const state = { search: q.search || '', range: q.range || q.date || 'all', need: q.need || '', emp: q.emp || '' };
    container.innerHTML =
      '<div class="toolbar">' +
      '<div class="search input-wrap">' + icon('search') + '<input class="input" type="search" placeholder="Search farmer, village, phone, crop…" value="' + esc(state.search) + '" data-f="search"></div>' +
      (opts.showEmployee && opts.employees ? '<select class="input" data-f="emp" aria-label="Employee"><option value="">All employees</option>' + opts.employees.map(e => '<option value="' + e.id + '"' + (e.id === state.emp ? ' selected' : '') + '>' + esc(e.name) + '</option>').join('') + '</select>' : '') +
      '<select class="input" data-f="need" aria-label="Farmer need"><option value="">All needs</option>' + NEEDS.map(n => '<option value="' + n.key + '"' + (n.key === state.need ? ' selected' : '') + '>Needs ' + n.label + '</option>').join('') + '</select>' +
      '<span class="sp"></span><button class="btn btn-primary" data-export>' + icon('download') + '<span class="label">Download Excel</span></button></div>' +
      '<div class="toolbar"><div class="chips" data-ranges>' + RANGES.map(r => '<button class="chip' + (state.range === r[0] ? ' active' : '') + '" data-range="' + r[0] + '">' + r[1] + '</button>').join('') +
      (/^\d{4}/.test(state.range) ? '<button class="chip active" data-range="' + state.range + '">' + icon('calendar') + fmtDate(state.range) + '</button>' : '') + '</div><span class="sp"></span><span class="result-count" data-rc></span></div>' +
      '<div data-out></div>';
    const out = container.querySelector('[data-out]');
    let current = [];
    const sync = () => {
      const p = new URLSearchParams();
      if (state.search) p.set('search', state.search);
      if (state.range && state.range !== 'all') p.set(/^\d{4}/.test(state.range) ? 'date' : 'range', state.range);
      if (state.need) p.set('need', state.need);
      if (state.emp) p.set('emp', state.emp);
      const s = p.toString();
      try { history.replaceState(null, '', '#/' + opts.base + (s ? '?' + s : '')); } catch (e) { /* ignore */ }
    };
    const render = () => {
      const s = state.search.trim().toLowerCase();
      current = opts.records.filter(r =>
        inRange(r, state.range) && (!state.need || isYes(r[state.need])) && (!state.emp || r.employeeId === state.emp) &&
        (!s || [r.farmerName, r.village, r.phone, r.crop, r.employeeName, r.others, r.address].join(' ').toLowerCase().includes(s)))
        .sort((a, b) => String(b.visitDate).localeCompare(String(a.visitDate)) || String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));
      container.querySelector('[data-rc]').textContent = current.length + ' of ' + opts.records.length + ' records';
      if (!current.length) {
        out.innerHTML = '<div class="glass empty"><div class="em-ic">' + icon('sprout') + '</div><b>' + (opts.records.length ? 'No records match these filters' : 'No farmer visits yet') + '</b><p>' + (opts.records.length ? 'Try a different date range or clear the search.' : (opts.emptyText || 'Submitted farmer details will show up here.')) + '</p>' + (opts.emptyCta || '') + '</div>';
        return;
      }
      out.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
        '<th>Visit date</th><th>Farmer</th><th>Village</th><th>Crop · Area</th><th>Needs</th><th>Next visit</th>' + (opts.showEmployee ? '<th>Employee</th>' : '') + '<th>Location</th></tr></thead><tbody>' +
        current.map((r, i) => '<tr class="clickable" data-id="' + esc(r.id) + '" style="animation-delay:' + Math.min(i, 20) * .02 + 's">' +
          '<td><span class="strong">' + fmtDate(r.visitDate) + '</span>' + (r._pending ? '<br><span class="pill pending">Unsynced</span>' : '') + '</td>' +
          '<td><span class="strong">' + esc(r.farmerName) + '</span><br><span class="muted">' + esc(r.phone) + '</span></td>' +
          '<td>' + esc(r.village) + '</td><td>' + esc(r.crop) + '<br><span class="muted">' + esc(r.area) + ' ac</span></td>' +
          '<td><div class="needs">' + needTags(r, 3) + '</div></td>' +
          '<td>' + (r.nextVisit ? fmtDate(r.nextVisit) : '<span class="muted">—</span>') + '</td>' +
          (opts.showEmployee ? '<td>' + esc(r.employeeName) + '</td>' : '') +
          '<td>' + (r.latitude ? '<a href="' + mapsLink(r) + '" target="_blank" rel="noopener" data-stop>' + icon('pin') + '</a> <span class="muted">±' + esc(r.accuracy || '?') + 'm</span>' : '—') + '</td></tr>').join('') +
        '</tbody></table></div>';
    };
    container.querySelector('[data-f="search"]').addEventListener('input', e => { state.search = e.target.value; render(); sync(); });
    container.querySelectorAll('select[data-f]').forEach(s => s.addEventListener('change', e => { state[e.target.dataset.f] = e.target.value; render(); sync(); }));
    container.querySelector('[data-ranges]').addEventListener('click', e => {
      const b = e.target.closest('[data-range]'); if (!b) return;
      state.range = b.dataset.range;
      container.querySelectorAll('[data-range]').forEach(x => x.classList.toggle('active', x === b));
      render(); sync();
    });
    out.addEventListener('click', e => {
      if (e.target.closest('[data-stop]')) return;
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const r = current.find(x => String(x.id) === tr.dataset.id);
      if (r) recordModal(r, { showEmployee: opts.showEmployee, onDelete: !r._pending && opts.onDelete, onDiscard: r._pending && opts.onDiscard });
    });
    container.querySelector('[data-export]').addEventListener('click', async e => {
      const b = e.currentTarget;
      if (!current.length) { UC.toast('Nothing to download', 'No records match the current filters.', 'warn'); return; }
      UC.setBusy(b, true);
      try {
        await Exporter.download(current.filter(r => !r._pending), { name: opts.exportName, title: opts.exportTitle });
        UC.toast('Excel downloaded', current.filter(r => !r._pending).length + ' records exported.');
      } catch (ex) { UC.toast('Download failed', ex.message, 'error'); }
      UC.setBusy(b, false);
    });
    render();
  }

  function skeleton(view) {
    view.innerHTML = '<div class="sk" style="height:46px;width:min(380px,80%);margin-bottom:22px"></div><div class="kpis">' + '<div class="sk" style="height:140px;border-radius:20px"></div>'.repeat(4) + '</div><div class="grid-2"><div class="sk" style="height:280px;border-radius:24px"></div><div class="sk" style="height:280px;border-radius:24px"></div></div>';
  }

  window.W = { kpi, animateCounts, bars, needs, needTags, recordModal, recordsView, inRange, skeleton, addDays };
})();
