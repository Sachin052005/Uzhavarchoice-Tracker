/* Uzhavar Choice — shared UI core: icons, scene, cursor, toasts, modals, PWA install, router */
(function () {
  'use strict';

  /* ---------------------------- ICONS ---------------------------- */
  const P = {
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
    userPlus: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
    users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    sprout: 'M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8zM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z',
    clipboard: 'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h6',
    history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
    pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    crosshair: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM22 12h-4M6 12H2M12 6V2M12 22v-4M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
    calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.2-6',
    wheat: 'M2 22 16 8M3.5 12.5l1.8-1.8a3.5 3.5 0 0 1 5 0L12 12.5l-1.8 1.8a3.5 3.5 0 0 1-5 0zM7.5 8.5l1.8-1.8a3.5 3.5 0 0 1 5 0L16 8.5l-1.8 1.8a3.5 3.5 0 0 1-5 0zM11.5 4.5l1.8-1.8a3.5 3.5 0 0 1 5 0L20 4.5l-1.8 1.8a3.5 3.5 0 0 1-5 0zM20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4z',
    droplet: 'M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z',
    tractor: 'M3 4h9l1 7M4 11V4M8 10V4M18 5c-.6 0-1 .4-1 1v5.6M22 18a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM14 18H8M2 13.5V11h15',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    check: 'M20 6 9 17l-5-5',
    x: 'M18 6 6 18M6 6l12 12',
    eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    eyeOff: 'M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22',
    mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
    refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.8-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
    menu: 'M3 6h18M3 12h18M3 18h18',
    chevR: 'M9 18l6-6-6-6',
    arrowL: 'M19 12H5M12 19l-7-7 7-7',
    arrowR: 'M5 12h14M12 5l7 7-7 7',
    trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
    install: 'M12 3v10M8 9l4 4 4-4M20 14v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3M8 22h8M12 19v3',
    lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
    ban: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2',
    send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
    seed: 'M12 21c-4 0-7-3-7-7 0-5 7-12 7-12s7 7 7 12c0 4-3 7-7 7zM12 21v-7M12 14l-3-3M12 16l3-3',
    pesticide: 'M9 2h6M10 2v3M14 2v3M8 5h8l1 3v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8zM7 12h10M10 15.5l1.5 1.5 3-3',
    bag: 'M6 7h12l1 14H5zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M9.5 14c1.5-3 3.5-3 5 0-1.5 3-3.5 3-5 0z',
    pot: 'M6 14h12l-1.6 7H7.6zM12 14V9M12 9c0-3 2-5 5-5 0 3-2 5-5 5zM12 11c0-2.5-1.7-4-4-4 0 2.5 1.7 4 4 4z',
    sprayer: 'M14 4h4l2 2-2 2h-4zM14 6H9a3 3 0 0 0-3 3v1M5 10h7v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM21 2.5l1-.5M21 9.5l1 .5M22 6h1',
    trend: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    area: 'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3M8 12h8M12 8v8',
    ext: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
    home: 'M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
    note: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
    plusSq: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8',
    plus: 'M12 5v14M5 12h14',
    info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
    alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
    cloudOff: 'M22.6 17A5 5 0 0 0 18 10h-1.3A8 8 0 0 0 5.5 5.5M5 5a8 8 0 0 0 4 15h9a5 5 0 0 0 1.7-.3M1 1l22 22',
    monitor: 'M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 21h8M12 17v4',
    smartphone: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
    dots: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    spinner: 'M12 2a10 10 0 0 1 10 10',
    filter: 'M22 3H2l8 9.46V19l4 2v-8.54z',
    copy: 'M9 9h11a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    link: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
    external: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
  };
  function icon(name, cls) {
    return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[name] || P.leaf) + '"/></svg>';
  }
  const spinner = '<svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 2a10 10 0 0 1 10 10" /><path d="M12 22a10 10 0 0 1-10-10" opacity=".3"/></svg>';

  const NEEDS = [
    { key: 'seed', label: 'Seed', icon: 'seed' },
    { key: 'pesticide', label: 'Pesticide', icon: 'pesticide' },
    { key: 'fertilizer', label: 'Fertilizer', icon: 'bag' },
    { key: 'drip', label: 'Drip', icon: 'droplet' },
    { key: 'machinery', label: 'Machinery', icon: 'tractor' },
    { key: 'nursery', label: 'Nursery', icon: 'pot' },
    { key: 'sprayer', label: 'Sprayer', icon: 'sprayer' },
  ];

  /* ---------------------------- HELPERS ---------------------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const parseYmd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = s => { const d = parseYmd(s) || (s ? new Date(s) : null); return d && !isNaN(d) ? pad(d.getDate()) + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() : '—'; };
  const fmtDateTime = s => { const d = s ? new Date(s) : null; if (!d || isNaN(d)) return '—'; let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return fmtDate(ymd(d)) + ', ' + h + ':' + pad(d.getMinutes()) + ' ' + ap; };
  const ago = s => {
    const d = s ? new Date(s) : null; if (!d || isNaN(d)) return 'never';
    const sec = (Date.now() - d) / 1000;
    if (sec < 60) return 'just now'; if (sec < 3600) return Math.floor(sec / 60) + 'm ago';
    if (sec < 86400) return Math.floor(sec / 3600) + 'h ago'; if (sec < 86400 * 30) return Math.floor(sec / 86400) + 'd ago';
    return fmtDate(ymd(d));
  };
  const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const num = v => { const n = parseFloat(String(v || '').replace(/[^\d.]/g, '')); return isNaN(n) ? 0 : n; };
  const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  const isYes = v => v === true || v === 'Yes' || v === 'true' || v === 'TRUE';
  const mapsLink = r => r.latitude && r.longitude ? 'https://www.google.com/maps?q=' + r.latitude + ',' + r.longitude : '';

  function countUp(el, to, dec) {
    const dur = 1100, t0 = performance.now(), from = 0;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (from + (to - from) * e).toLocaleString('en-IN', { maximumFractionDigits: dec || 0, minimumFractionDigits: 0 });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------------------- SCENE ---------------------------- */
  function scene() {
    if ($('.scene')) return;
    const s = document.createElement('div');
    s.className = 'scene';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<div class="aurora a1"></div><div class="aurora a2"></div><div class="aurora a3"></div>' +
      '<div class="field"><div class="furrows"></div></div><canvas></canvas><div class="grain"></div>';
    document.body.prepend(s);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // floating agri icons
    const kinds = ['leaf', 'wheat', 'sprout', 'droplet', 'sun', 'seed', 'tractor', 'leaf', 'pot', 'wheat'];
    const n = innerWidth < 700 ? 7 : 14;
    if (!reduce) for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      const size = 22 + Math.random() * 40;
      d.className = 'float-icon' + (Math.random() < .3 ? ' o' : '');
      d.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + size + 'px;height:' + size + 'px;animation-duration:' + (22 + Math.random() * 26) + 's;animation-delay:' + (-Math.random() * 40) + 's;--sway:' + ((Math.random() - .5) * 160) + 'px;--rot:' + ((Math.random() - .5) * 260) + 'deg';
      d.innerHTML = icon(kinds[i % kinds.length]);
      s.appendChild(d);
    }
    // fireflies / pollen
    const cv = $('canvas', s), ctx = cv.getContext('2d');
    let W, H, dots = [];
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
      const count = Math.round(Math.min(70, innerWidth / 22));
      dots = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.8 + .6) * dpr, vx: (Math.random() - .5) * .25 * dpr, vy: -(Math.random() * .35 + .08) * dpr, p: Math.random() * 6.28, hue: Math.random() < .75 ? '160,235,110' : '246,193,90' }));
    };
    resize(); addEventListener('resize', resize);
    let mx = -1e4, my = -1e4;
    addEventListener('pointermove', e => { const dpr = Math.min(devicePixelRatio || 1, 2); mx = e.clientX * dpr; my = e.clientY * dpr; }, { passive: true });
    if (reduce) return;
    const loop = () => {
      ctx.clearRect(0, 0, W, H);
      for (const d of dots) {
        d.p += .03; d.x += d.vx + Math.sin(d.p) * .15; d.y += d.vy;
        const dx = d.x - mx, dy = d.y - my, dist = Math.hypot(dx, dy);
        if (dist < 140) { d.x += dx / dist * 1.4; d.y += dy / dist * 1.4; }
        if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
        if (d.x < -10) d.x = W + 10; if (d.x > W + 10) d.x = -10;
        const a = .35 + Math.sin(d.p) * .3;
        ctx.beginPath(); ctx.fillStyle = 'rgba(' + d.hue + ',' + a + ')';
        ctx.shadowBlur = 12; ctx.shadowColor = 'rgba(' + d.hue + ',.9)';
        ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(loop);
    };
    if (!document.hidden) loop(); else document.addEventListener('visibilitychange', function f() { loop(); document.removeEventListener('visibilitychange', f); });
  }

  /* ---------------------------- LOGO CURSOR ---------------------------- */
  function cursor() {
    if (!matchMedia('(pointer: fine)').matches) return;
    const root = document.documentElement;
    const c = document.createElement('div'); c.className = 'cursor';
    c.innerHTML = '<img class="cursor-logo" src="assets/img/mark.png" alt="">';
    c.style.transform = 'translate3d(-100px,-100px,0)';
    document.body.append(c);
    root.classList.add('logo-cursor', 'cursor-out');
    let x = -100, y = -100;
    const interactive = 'a,button,[role=button],label,select,summary,.kpi,.li,.emp-card,.need label,.chip,tr.clickable,.bar-col,.hbar,input[type=checkbox],input[type=date]';
    const texty = 'input:not([type=checkbox]):not([type=date]):not([type=button]):not([type=submit]),textarea';
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      root.classList.remove('cursor-out');
      const t = e.target;
      root.classList.toggle('cursor-text', !!(t.closest && t.closest(texty)));
      root.classList.toggle('cursor-hover', !!(t.closest && t.closest(interactive)) && !t.closest(texty));
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      root.classList.add('cursor-down');
      for (let i = 0; i < 6; i++) {
        const b = document.createElement('i'); b.className = 'cursor-burst';
        const a = Math.PI * 2 * i / 6 + Math.random() * .5, d = 22 + Math.random() * 18;
        b.style.cssText = 'left:' + (x - 4) + 'px;top:' + (y - 4) + 'px;--dx:' + Math.cos(a) * d + 'px;--dy:' + Math.sin(a) * d + 'px;background:' + (i % 3 === 0 ? '#ee7a33' : i % 3 === 1 ? '#8ae04f' : '#f6c15a');
        document.body.appendChild(b); setTimeout(() => b.remove(), 700);
      }
    });
    addEventListener('pointerup', () => root.classList.remove('cursor-down'));
    document.addEventListener('mouseleave', () => root.classList.add('cursor-out'));
    document.addEventListener('mouseenter', () => root.classList.remove('cursor-out'));
  }

  /* ---------------------------- TOASTS / MODAL ---------------------------- */
  function toast(title, body, type, ms) {
    type = type || 'success'; ms = ms || (type === 'error' ? 6000 : 4200);
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const ic = { success: 'check', error: 'alert', info: 'info', warn: 'alert' }[type] || 'info';
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = '<div class="ic">' + icon(ic) + '</div><div><b>' + esc(title) + '</b>' + (body ? '<div class="t-body">' + body + '</div>' : '') + '</div><span class="bar" style="animation-duration:' + ms + 'ms"></span>';
    box.appendChild(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 350); };
    t.addEventListener('click', kill);
    setTimeout(kill, ms);
  }

  function modal(html, opts) {
    opts = opts || {};
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = '<div class="modal glass ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(bd);
    const close = () => { bd.classList.add('out'); setTimeout(() => bd.remove(), 250); document.removeEventListener('keydown', onKey); opts.onClose && opts.onClose(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('[data-close]')) close(); });
    const f = bd.querySelector('input,button:not([data-close])'); if (f && !opts.noFocus) setTimeout(() => f.focus(), 60);
    return { el: bd.firstChild, close };
  }

  function confirmBox(title, text, okLabel, danger) {
    return new Promise(res => {
      const m = modal('<div class="modal-head"><div><h3>' + esc(title) + '</h3><p>' + text + '</p></div></div>' +
        '<div class="form-actions" style="margin-top:8px"><button class="btn" data-close>Cancel</button><button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-ok>' + esc(okLabel || 'Confirm') + '</button></div>',
        { onClose: () => res(false) });
      m.el.querySelector('[data-ok]').addEventListener('click', () => { res(true); m.close(); });
    });
  }

  function successBurst() {
    const s = document.createElement('div'); s.className = 'success-burst';
    let leaves = '';
    for (let i = 0; i < 18; i++) {
      const a = Math.PI * 2 * i / 18, d = 120 + Math.random() * 120;
      leaves += '<i class="leafp ' + (i % 3 === 1 ? 'o' : i % 3 === 2 ? 's' : '') + '" style="--x:' + Math.cos(a) * d + 'px;--y:' + Math.sin(a) * d + 'px;--r:' + (Math.random() * 540) + 'deg;animation-delay:' + (Math.random() * .15) + 's"></i>';
    }
    s.innerHTML = leaves + '<div class="disc"><svg viewBox="0 0 52 52"><path class="ck" d="M14 27l8 8 16-17"/></svg></div>';
    document.body.appendChild(s); setTimeout(() => s.remove(), 2200);
  }

  function setBusy(btn, busy) {
    if (!btn) return;
    if (!btn.querySelector('.spin')) btn.insertAdjacentHTML('beforeend', spinner);
    btn.classList.toggle('loading', !!busy); btn.disabled = !!busy;
  }

  /* ---------------------------- PWA / INSTALL ---------------------------- */
  let deferredPrompt = null;
  const installListeners = [];
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const platform = {
    ios: /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    android: /android/i.test(ua),
    mac: /Macintosh/.test(ua) && !(navigator.maxTouchPoints > 1),
    win: /Windows/.test(ua),
    safari: /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua),
    firefox: /firefox|fxios/i.test(ua),
    edge: /edg\//i.test(ua),
  };
  function deviceLabel() {
    if (platform.ios) return 'iPhone / iPad'; if (platform.android) return 'Android'; if (platform.mac) return 'Mac'; if (platform.win) return 'Windows'; return 'this device';
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; installListeners.forEach(f => f()); });
  addEventListener('appinstalled', () => { deferredPrompt = null; toast('App installed', 'Uzhavar Choice is now on your ' + deviceLabel() + '.'); installListeners.forEach(f => f()); });

  async function install() {
    if (isStandalone()) { toast('Already installed', 'You are using the installed app.', 'info'); return; }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const r = await deferredPrompt.userChoice.catch(() => ({}));
      deferredPrompt = null; installListeners.forEach(f => f());
      if (r && r.outcome === 'accepted') successBurst();
      return;
    }
    let steps;
    if (platform.ios) steps = ['Open this page in <b>Safari</b>', 'Tap the <b>Share</b> button ' + icon('share'), 'Choose <b>Add to Home Screen</b> ' + icon('plusSq'), 'Tap <b>Add</b> — the app icon appears on your home screen'];
    else if (platform.mac && platform.safari) steps = ['In the Safari menu bar choose <b>File</b>', 'Click <b>Add to Dock…</b>', 'Click <b>Add</b> — open it from the Dock or Launchpad'];
    else if (platform.firefox) steps = ['Firefox does not support installing web apps on desktop', 'Open this page in <b>Chrome</b>, <b>Edge</b> or <b>Safari</b>', 'Then tap <b>Install app</b> again'];
    else if (platform.android) steps = ['Tap the browser menu <b>⋮</b>', 'Choose <b>Install app</b> or <b>Add to Home screen</b>', 'Confirm with <b>Install</b>'];
    else steps = ['Click the install icon ' + icon('install') + ' at the right end of the address bar', 'Or open the browser menu <b>⋮</b> → <b>Cast, save and share</b> → <b>Install page as app</b>' + (platform.edge ? ' (Edge: <b>Apps → Install this site as an app</b>)' : ''), 'Click <b>Install</b> — it opens in its own window and appears in your Start menu / Applications'];
    modal('<div class="modal-head"><div><h3>Install Uzhavar Choice</h3><p>Add the app to your ' + deviceLabel() + ' for one-tap access, full-screen and faster loading.</p></div><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<ol class="list install-steps" style="padding:0;margin:0;list-style:none">' + steps.map((s, i) => '<li class="li" style="animation-delay:' + i * .08 + 's"><span class="ic" style="font-weight:800">' + (i + 1) + '</span><div class="meta" style="white-space:normal">' + s + '</div></li>').join('') + '</ol>' +
      (location.protocol !== 'https:' && location.hostname !== 'localhost' ? '<p class="hint" style="margin-top:14px">' + icon('alert') + ' Installing needs a secure (https) link — it will work once deployed on Vercel or Render.</p>' : ''));
  }
  function bindInstall(el, onState) {
    if (!el) return;
    const update = () => {
      const st = isStandalone() ? 'installed' : deferredPrompt ? 'ready' : 'manual';
      onState && onState(st);
    };
    installListeners.push(update); update();
    el.addEventListener('click', install);
  }

  /* ---------------------------- SESSION ---------------------------- */
  const SESSION_KEY = 'uc_session';
  const session = {
    get: () => store.get(SESSION_KEY, null),
    set: v => store.set(SESSION_KEY, v),
    clear: () => store.del(SESSION_KEY),
  };
  function guard(role) {
    const s = session.get();
    if (!s || !s.token || !s.user || (role && s.user.role !== role)) {
      location.replace('index.html' + (s && s.user ? '' : '?next=' + encodeURIComponent(location.pathname.split('/').pop())));
      return null;
    }
    return s;
  }
  async function signOut() {
    const s = session.get();
    if (s && s.token && window.API) API.call('auth.logout', {}, s.token).catch(() => {});
    session.clear();
    document.body.style.transition = 'opacity .35s, filter .35s'; document.body.style.opacity = '0'; document.body.style.filter = 'blur(6px)';
    setTimeout(() => location.replace('index.html'), 320);
  }

  /* ---------------------------- ROUTER ---------------------------- */
  function router(routes, fallback) {
    const run = () => {
      const h = location.hash.replace(/^#\/?/, '') || fallback;
      const [path, qs] = h.split('?');
      const parts = path.split('/');
      const q = Object.fromEntries(new URLSearchParams(qs || ''));
      const fn = routes[parts[0]] || routes[fallback];
      fn(parts.slice(1), q, parts[0]);
      document.body.classList.remove('nav-open');
      window.scrollTo({ top: 0 });
    };
    addEventListener('hashchange', run); run();
    return run;
  }

  /* ---------------------------- SHELL ---------------------------- */
  function shell(opts) {
    // opts: { role, user, nav:[{id,label,icon,href}], bottom:[ids] }
    const u = opts.user;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="shell">' +
      '<aside class="sidebar" id="sidebar" aria-label="Main navigation">' +
      '<div class="sb-brand"><img class="mark" src="assets/img/mark.png" alt=""><div><b>Uzhavar <span>Choice</span></b><small>' + (opts.role === 'admin' ? 'Admin console' : 'Field employee') + '</small></div></div>' +
      '<div class="sb-section">Menu</div>' +
      '<nav style="display:grid;gap:4px">' + opts.nav.map(n => '<a class="nav-item" data-nav="' + n.id + '" href="' + n.href + '">' + icon(n.icon) + '<span>' + n.label + '</span>' + (n.count ? '<span class="count" data-count="' + n.id + '"></span>' : '') + '</a>').join('') + '</nav>' +
      '<div class="sb-spacer"></div>' +
      '<button class="nav-item install-nav" id="sbInstall" type="button" hidden>' + icon('install') + '<span>Install app</span></button>' +
      '<div class="sb-user"><div class="avatar">' + esc(initials(u.name)) + '</div><div class="meta"><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></div></div>' +
      '<button class="nav-item signout" id="signOut" type="button">' + icon('logout') + '<span>Sign out</span></button>' +
      '</aside>' +
      '<div class="scrim" id="scrim"></div>' +
      '<div class="main"><header class="topbar"><button class="btn btn-icon menu-btn" id="menuBtn" aria-label="Open menu">' + icon('menu') + '</button>' +
      '<div class="title"><div class="crumb" id="crumb"></div><h1 id="pageTitle">Dashboard</h1></div>' +
      '<div class="actions"><span class="net" id="net">Online</span><button class="btn btn-sm" id="refreshBtn" title="Refresh data">' + icon('refresh') + '<span class="label">Refresh</span></button></div></header>' +
      '<main class="view" id="view"></main></div></div>' +
      '<nav class="bottom-nav" aria-label="Quick navigation">' + opts.nav.filter(n => !opts.bottom || opts.bottom.includes(n.id)).map(n => '<a data-nav="' + n.id + '" href="' + n.href + '">' + icon(n.icon) + '<span>' + (n.short || n.label) + '</span></a>').join('') + '</nav>');
    $('#menuBtn').onclick = () => document.body.classList.toggle('nav-open');
    $('#scrim').onclick = () => document.body.classList.remove('nav-open');
    $('#signOut').onclick = async () => { if (await confirmBox('Sign out?', 'You will need your mail ID and password to sign in again.', 'Sign out', true)) signOut(); };
    const sbI = $('#sbInstall');
    bindInstall(sbI, st => { sbI.hidden = st === 'installed'; });
    const net = $('#net');
    const upd = () => { const on = navigator.onLine; net.textContent = on ? 'Online' : 'Offline'; net.classList.toggle('off', !on); };
    addEventListener('online', upd); addEventListener('offline', upd); upd();
    return {
      view: $('#view'),
      setActive(id) { $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === id)); },
      setTitle(t, crumbs) {
        $('#pageTitle').textContent = t; document.title = t + ' · Uzhavar Choice';
        $('#crumb').innerHTML = (crumbs || []).map(c => c.href ? '<a href="' + c.href + '">' + esc(c.label) + '</a>' : esc(c.label)).join(' ' + icon('chevR') + ' ');
      },
      setCount(id, n) { const el = $('[data-count="' + id + '"]'); if (el) el.textContent = n; },
      onRefresh(fn) { $('#refreshBtn').onclick = fn; },
    };
  }

  function demoBanner() {
    if (window.API && API.demo) {
      document.body.insertAdjacentHTML('beforeend', '<div class="demo-banner">Demo mode · data stays in this browser · set API_URL in assets/js/config.js</div>');
    }
  }

  window.UC = { icon, spinner, NEEDS, $, $$, esc, store, ymd, today, parseYmd, fmtDate, fmtDateTime, ago, initials, num, greeting, isYes, mapsLink, countUp,
    scene, cursor, toast, modal, confirmBox, successBurst, setBusy, install, bindInstall, isStandalone, deviceLabel, platform, session, guard, signOut, router, shell, demoBanner, MON, pad };

  document.addEventListener('DOMContentLoaded', () => { scene(); cursor(); });
})();
