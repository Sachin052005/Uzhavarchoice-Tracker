/* Uzhavar Choice — login page */
(function () {
  'use strict';
  const { $, icon, toast, modal, setBusy, session, bindInstall, deviceLabel, esc } = UC;

  // already signed in → go straight in
  const existing = session.get();
  if (existing && existing.token && existing.user) {
    location.replace(existing.user.role === 'admin' ? 'admin.html' : 'employee.html');
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    // icons into inputs
    document.querySelectorAll('[data-ic]').forEach(w => w.insertAdjacentHTML('afterbegin', icon(w.dataset.ic)));
    $('#togglePw').innerHTML = icon('eye');
    $('#f1').innerHTML = icon('crosshair') + 'Accurate GPS visits';
    $('#f2').innerHTML = icon('smartphone') + 'Works as an app';
    $('#f3').innerHTML = icon('grid') + 'Live Google Sheet';
    $('#yr').textContent = new Date().getFullYear();
    $('#grow').innerHTML = growSvg();
    UC.demoBanner();

    const qs = new URLSearchParams(location.search);
    if (qs.get('expired')) toast('Session ended', 'Please sign in again.', 'info');
    if (qs.get('email')) $('#email').value = qs.get('email');
    if (qs.get('set')) toast('Password saved', 'Sign in with your new password.');
    setTimeout(() => ($('#email').value ? $('#password') : $('#email')).focus(), 900);

    // show / hide password
    $('#togglePw').addEventListener('click', () => {
      const p = $('#password'); const show = p.type === 'password';
      p.type = show ? 'text' : 'password';
      $('#togglePw').innerHTML = icon(show ? 'eyeOff' : 'eye');
      $('#togglePw').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
    $('#password').addEventListener('keyup', e => { $('#capsHint').hidden = !(e.getModifierState && e.getModifierState('CapsLock')); });

    // submit
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = $('#email'), pw = $('#password'), err = $('#formErr');
      err.textContent = '';
      [email, pw].forEach(i => i.classList.remove('invalid'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { email.classList.add('invalid'); err.textContent = 'Enter a valid mail ID.'; email.focus(); return; }
      if (!pw.value) { pw.classList.add('invalid'); err.textContent = 'Enter your password.'; pw.focus(); return; }
      const btn = $('#loginBtn'); setBusy(btn, true);
      try {
        const r = await API.call('auth.login', { email: email.value.trim(), password: pw.value });
        session.set({ token: r.token, user: r.user, at: Date.now() });
        btn.querySelector('.label').textContent = 'Welcome, ' + r.user.name.split(' ')[0] + '!';
        setBusy(btn, false); btn.disabled = true;
        UC.successBurst();
        const card = $('#card');
        card.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1), opacity .7s, filter .7s';
        setTimeout(() => { card.style.transform = 'translateY(-30px) scale(.96)'; card.style.opacity = '0'; card.style.filter = 'blur(8px)'; }, 650);
        setTimeout(() => location.replace(r.user.role === 'admin' ? 'admin.html' : 'employee.html'), 1150);
      } catch (ex) {
        setBusy(btn, false);
        err.textContent = ex.message;
        pw.classList.add('invalid'); setTimeout(() => pw.classList.remove('invalid'), 500);
      }
    });

    // forgot password
    $('#forgotBtn').addEventListener('click', () => {
      const m = modal('<div class="modal-head"><div><h3>Reset password</h3><p>Enter your registered mail ID to generate a password reset link.</p></div><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">' + icon('x') + '</button></div>' +
        '<form id="fpForm" class="auth-form"><div class="field"><label for="fpEmail">Mail ID</label><div class="input-wrap">' + icon('mail') + '<input class="input" id="fpEmail" type="email" placeholder="you@example.com" required value="' + esc($('#email').value) + '"></div></div>' +
        '<div class="err-msg" id="fpErr"></div><button class="btn btn-primary btn-block" id="fpBtn"><span class="label">Get reset link</span></button></form>');
      m.el.querySelector('#fpForm').addEventListener('submit', async ev => {
        ev.preventDefault();
        const v = m.el.querySelector('#fpEmail').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { m.el.querySelector('#fpErr').textContent = 'Enter a valid mail ID.'; return; }
        const b = m.el.querySelector('#fpBtn'); setBusy(b, true);
        try {
          const r = await API.call('auth.forgot', { email: v });
          m.close();
          if (r.demoLink) toast('Reset link ready', '<a href="' + r.demoLink + '">Open the reset link</a>', 'info', 15000);
          else toast('No account found', 'No active account matches ' + esc(v) + '.', 'warn');
        } catch (ex) { setBusy(b, false); m.el.querySelector('#fpErr').textContent = ex.message; }
      });
    });

    // install as app
    bindInstall($('#installBox'), st => {
      const box = $('#installBox');
      box.classList.toggle('done', st === 'installed');
      $('#installIc').innerHTML = icon(st === 'installed' ? 'check' : 'install');
      $('#installTitle').textContent = st === 'installed' ? 'Running as installed app' : 'Install as app';
      $('#installSub').textContent = st === 'installed' ? 'You are all set on this ' + deviceLabel() : st === 'ready' ? 'One click — add to your ' + deviceLabel() : 'Windows · Mac · Android · iPhone';
      $('#installGo').innerHTML = st === 'installed' ? '' : '<span class="btn btn-soil btn-sm">' + (st === 'ready' ? 'Install' : 'How?') + '</span>';
    });

    // subtle 3D tilt + parallax (desktop)
    if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const card = $('#card'), grow = $('#grow');
      addEventListener('pointermove', e => {
        const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
        if (!card.style.opacity) card.style.transform = 'perspective(1200px) rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 6) + 'deg)';
        grow.style.transform = 'translate(' + (x * -14) + 'px,' + (y * -8) + 'px)';
      });
    }
  });

  function growSvg() {
    const plant = (x, s, d) => {
      const T = (v) => 'animation-delay:' + (d + v).toFixed(2) + 's';
      return '<g transform="translate(' + x + ',212) scale(' + s + ') translate(-140,-212)"><g class="plant" style="animation-delay:' + d + 's">' +
        '<path class="stem" style="' + T(0) + '" d="M140 212 C140 180 134 150 146 108"/>' +
        '<path class="lf r" style="' + T(.7) + '" fill="url(#lg)" d="M139 172 C118 168 104 152 100 132 C122 134 136 150 139 172Z"/>' +
        '<path class="lf" style="' + T(.95) + '" fill="url(#lg)" d="M141 146 C160 138 176 122 180 100 C158 104 144 122 141 146Z"/>' +
        '<path class="lf" style="' + T(1.2) + ';transform-origin:bottom center" fill="url(#lg2)" d="M146 108 C136 92 138 74 152 60 C162 78 160 96 146 108Z"/>' +
        '</g></g>';
    };
    let drops = '';
    [[128, 0], [262, .9], [372, 1.6], [196, 2.1], [318, .4]].forEach(([x, d]) => { drops += '<ellipse class="drop" style="animation-delay:' + d + 's" cx="' + x + '" cy="40" rx="2.2" ry="4" fill="#5fd3c6"/>'; });
    let rays = '';
    for (let i = 0; i < 12; i++) rays += '<line x1="430" y1="22" x2="430" y2="10" transform="rotate(' + i * 30 + ' 430 70)"/>';
    return '<svg viewBox="0 0 520 250" role="img" aria-label="Growing crops illustration">' +
      '<defs><linearGradient id="lg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3d8a1c"/><stop offset="1" stop-color="#9be15d"/></linearGradient>' +
      '<linearGradient id="lg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5cb82e"/><stop offset="1" stop-color="#c4f58f"/></linearGradient>' +
      '<radialGradient id="sg"><stop offset="0" stop-color="#ffe29a"/><stop offset=".6" stop-color="#f6c15a"/><stop offset="1" stop-color="#ee7a33"/></radialGradient>' +
      '<linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(92,184,46,.28)"/><stop offset="1" stop-color="rgba(92,184,46,0)"/></linearGradient></defs>' +
      '<g class="sunorb"><circle cx="430" cy="70" r="60" fill="rgba(246,193,90,.12)"/><circle cx="430" cy="70" r="32" fill="url(#sg)"/>' +
      '<g class="ray" stroke="rgba(246,193,90,.55)" stroke-width="3" stroke-linecap="round">' + rays + '</g></g>' +
      '<path d="M0 212 C90 170 170 186 260 196 C350 206 420 168 520 186 L520 250 L0 250Z" fill="url(#hill)"/>' +
      '<line x1="60" y1="36" x2="420" y2="36" stroke="rgba(95,211,198,.35)" stroke-width="2" stroke-dasharray="3 7"/>' + drops +
      plant(140, 1, .4) + plant(262, .8, .9) + plant(372, .65, 1.4) + plant(200, .45, 1.9) + plant(318, .5, 2.2) +
      '<line class="ground" x1="20" y1="212" x2="500" y2="212"/>' +
      '<path d="M20 222 H500 M60 232 H460 M110 242 H410" stroke="rgba(238,122,51,.18)" stroke-width="2" stroke-dasharray="2 10"/>' +
      '</svg>';
  }
})();
