/* Uzhavar Choice — set / reset password from mailed link */
(function () {
  'use strict';
  const { $, icon, esc, setBusy, initials } = UC;

  document.addEventListener('DOMContentLoaded', async () => {
    UC.demoBanner();
    const token = new URLSearchParams(location.search).get('token') || '';
    // hide the token from the address bar / history once read
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    const box = $('#state');
    if (!token) return fail('This link is incomplete. Open the full link from your mail.');
    let info;
    try { info = await API.call('auth.verifyToken', { token }); } catch (e) { return fail(e.message); }

    const isReset = info.type === 'reset';
    box.innerHTML =
      '<h2>' + (isReset ? 'Reset your password' : 'Set your password') + '</h2>' +
      '<p class="sub">' + (isReset ? 'Choose a new password for your account.' : 'Welcome to the team! One step to activate your account.') + '</p>' +
      '<div class="who"><div class="avatar">' + esc(initials(info.name)) + '</div><div style="min-width:0"><b style="display:block">' + esc(info.name) + '</b><small style="color:var(--muted)">' + esc(info.email) + ' · ' + (info.role === 'admin' ? 'Admin' : 'Field employee') + '</small></div></div>' +
      '<form class="auth-form" id="pwForm" novalidate>' +
      '<input type="email" autocomplete="username" value="' + esc(info.email) + '" hidden>' +
      '<div class="field"><label for="pw1">New password</label><div class="input-wrap">' + icon('lock') + '<input class="input" id="pw1" type="password" autocomplete="new-password" placeholder="At least 8 characters"><button type="button" class="input-action" id="tg" aria-label="Show password">' + icon('eye') + '</button></div>' +
      '<div class="pw-meter" id="meter"><span></span><span></span><span></span><span></span></div></div>' +
      '<div class="pw-rules"><ul>' +
      '<li data-r="len">' + icon('check') + '8+ characters</li><li data-r="let">' + icon('check') + 'A letter</li>' +
      '<li data-r="num">' + icon('check') + 'A number</li><li data-r="mix">' + icon('check') + 'Upper & lower case</li></ul></div>' +
      '<div class="field"><label for="pw2">Confirm password</label><div class="input-wrap">' + icon('shield') + '<input class="input" id="pw2" type="password" autocomplete="new-password" placeholder="Type it again"></div></div>' +
      '<div class="err-msg" id="err" role="alert"></div>' +
      '<button class="btn btn-primary btn-block" id="saveBtn" style="height:50px"><span class="label">' + (isReset ? 'Save new password' : 'Activate my account') + '</span></button></form>';

    const pw1 = $('#pw1'), pw2 = $('#pw2');
    const rules = { len: v => v.length >= 8, let: v => /[A-Za-z]/.test(v), num: v => /\d/.test(v), mix: v => /[a-z]/.test(v) && /[A-Z]/.test(v) };
    const colors = ['#ff6b6b', '#ee7a33', '#f6c15a', '#8ae04f'];
    pw1.addEventListener('input', () => {
      const v = pw1.value; let score = 0;
      Object.keys(rules).forEach(k => { const ok = rules[k](v); document.querySelector('[data-r="' + k + '"]').classList.toggle('ok', ok); if (ok) score++; });
      if (v.length >= 12 && /[^A-Za-z0-9]/.test(v)) score = 4;
      document.querySelectorAll('#meter span').forEach((s, i) => { s.style.background = i < score ? colors[score - 1] : ''; });
    });
    $('#tg').addEventListener('click', () => { const s = pw1.type === 'password'; pw1.type = pw2.type = s ? 'text' : 'password'; $('#tg').innerHTML = icon(s ? 'eyeOff' : 'eye'); });

    $('#pwForm').addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#err'); err.textContent = '';
      if (!rules.len(pw1.value) || !rules.let(pw1.value) || !rules.num(pw1.value)) { err.textContent = 'Use at least 8 characters with letters and numbers.'; pw1.classList.add('invalid'); setTimeout(() => pw1.classList.remove('invalid'), 500); return; }
      if (pw1.value !== pw2.value) { err.textContent = 'Passwords do not match.'; pw2.classList.add('invalid'); setTimeout(() => pw2.classList.remove('invalid'), 500); return; }
      const b = $('#saveBtn'); setBusy(b, true);
      try {
        const r = await API.call('auth.setPassword', { token, password: pw1.value });
        UC.successBurst();
        box.innerHTML = '<div class="invite-sent"><div class="envelope">' + icon('check') + '</div><h2 style="margin-top:0">You are all set!</h2><p class="sub">Your password is saved. Taking you to sign in…</p></div>';
        setTimeout(() => location.replace('index.html?set=1&email=' + encodeURIComponent(r.email)), 1900);
      } catch (ex) { setBusy(b, false); err.textContent = ex.message; }
    });
  });

  function fail(msg) {
    $('#state').innerHTML = '<div class="empty"><div class="em-ic">' + icon('alert') + '</div><b>Link problem</b><p>' + esc(msg) + '</p>' +
      '<a class="btn btn-primary" href="index.html">' + icon('arrowL') + 'Go to sign in</a></div>';
  }
})();
