/* Uzhavar Choice — Excel (.xlsx) export via SheetJS (loaded on demand) */
(function () {
  'use strict';
  const LIB = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  let loading = null;
  function loadLib() {
    if (window.XLSX) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = LIB; s.onload = res;
      s.onerror = () => { loading = null; rej(new Error('Could not load the Excel library. Check your internet connection.')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  const COLS = [
    ['S.No', 6], ['Visit Date', 12], ['Farmer Name', 22], ['Village', 18], ['Phone', 14], ['Crop', 16], ['Area (acres)', 11],
    ['Seed', 7], ['Pesticide', 10], ['Fertilizer', 10], ['Drip', 7], ['Machinery', 11], ['Nursery', 9], ['Sprayer', 9],
    ['Next Visit', 12], ['Notes', 34], ['Latitude', 12], ['Longitude', 12], ['GPS Accuracy (m)', 10], ['Address', 46], ['Google Maps', 40],
    ['Employee Name', 18], ['Employee Mail ID', 26], ['Submitted At', 20], ['Record ID', 16],
  ];
  const yn = v => (UC.isYes(v) ? 'Yes' : 'No');

  async function download(records, opts) {
    opts = opts || {};
    await loadLib();
    const rows = records.slice().sort((a, b) => String(b.visitDate).localeCompare(String(a.visitDate)) || String(b.submittedAt).localeCompare(String(a.submittedAt)))
      .map((r, i) => [i + 1, r.visitDate, r.farmerName, r.village, r.phone, r.crop, UC.num(r.area) || r.area,
        yn(r.seed), yn(r.pesticide), yn(r.fertilizer), yn(r.drip), yn(r.machinery), yn(r.nursery), yn(r.sprayer),
        r.nextVisit || '', r.others || '', r.latitude ? +r.latitude : '', r.longitude ? +r.longitude : '', r.accuracy ? +r.accuracy : '', r.address || '', UC.mapsLink(r),
        r.employeeName, r.employeeEmail, UC.fmtDateTime(r.submittedAt), r.id]);
    const ws = XLSX.utils.aoa_to_sheet([COLS.map(c => c[0]), ...rows]);
    ws['!cols'] = COLS.map(c => ({ wch: c[1] }));
    ws['!autofilter'] = { ref: 'A1:' + XLSX.utils.encode_col(COLS.length - 1) + (rows.length + 1) };
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    // clickable map links
    rows.forEach((r, i) => { const url = r[20]; if (url) { const ref = 'U' + (i + 2); ws[ref].l = { Target: url, Tooltip: 'Open in Google Maps' }; } });

    // summary sheet
    const NEEDS = UC.NEEDS;
    const acres = records.reduce((s, r) => s + UC.num(r.area), 0);
    const byEmp = {};
    records.forEach(r => { byEmp[r.employeeName] = (byEmp[r.employeeName] || 0) + 1; });
    const sum = [
      ['Uzhavar Choice — Field Report'], [opts.title || 'All employees'], ['Generated', UC.fmtDateTime(new Date().toISOString())], [],
      ['Total farmer visits', records.length], ['Total area (acres)', +acres.toFixed(2)], ['Unique villages', new Set(records.map(r => String(r.village).trim().toLowerCase())).size], [],
      ['Farmer need', 'Farmers'], ...NEEDS.map(n => [n.label, records.filter(r => UC.isYes(r[n.key])).length]), [],
      ['Employee', 'Visits'], ...Object.entries(byEmp).sort((a, b) => b[1] - a[1]),
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(sum);
    ws2['!cols'] = [{ wch: 28 }, { wch: 16 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Farmer Records');
    XLSX.utils.book_append_sheet(wb, ws2, 'Summary');
    wb.Props = { Title: 'Uzhavar Choice Farmer Records', Author: 'Uzhavar Choice' };
    const safe = String(opts.name || 'All').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'Records';
    XLSX.writeFile(wb, 'UzhavarChoice_' + safe + '_' + UC.today() + '.xlsx', { compression: true });
  }

  window.Exporter = { download };
})();
