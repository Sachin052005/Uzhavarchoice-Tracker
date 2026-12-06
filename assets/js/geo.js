/* Uzhavar Choice — accurate GPS capture
 *
 * Why the old version was wrong:
 *  - getCurrentPosition() returns the FIRST fix the device has. On phones that is often a cached
 *    position or a coarse Wi-Fi/cell-tower estimate (hundreds of metres off) while GPS is still warming up.
 *  - No accuracy check, no rejection of stale readings, and nothing told the employee the fix was poor.
 *
 * What this does:
 *  - watchPosition() with high accuracy, collecting readings for up to `maxWait` ms.
 *  - Treats readings older than the request (cached fixes) as a fallback only.
 *  - Keeps the most accurate reading; stops early once accuracy <= `target` metres and has settled.
 *  - Reports live progress so the UI can show "±120 m → ±8 m".
 *  - Explains permission / insecure-context / GPS-off problems in plain words.
 */
(function () {
  'use strict';

  function why(err) {
    if (!window.isSecureContext) return 'Location needs a secure https:// link. Open the deployed app (Vercel/Render) instead of a plain http address.';
    if (!err) return 'Could not get your location.';
    if (err.code === 1) return 'Location permission is blocked. Tap the lock icon in the address bar → Site settings → Location → Allow, then try again. On phones also turn ON device Location (GPS).';
    if (err.code === 2) return 'Your device could not find a position. Turn ON Location/GPS, move to an open area away from buildings, and try again.';
    if (err.code === 3) return 'GPS took too long. Step outside or near a window and tap Capture again.';
    return err.message || 'Could not get your location.';
  }

  async function permissionState() {
    try { const p = await navigator.permissions.query({ name: 'geolocation' }); return p.state; } catch (e) { return 'unknown'; }
  }

  /**
   * capture({ target=15, maxWait=25000, onProgress(fix, readings) }) → Promise<fix>
   * fix = { lat, lng, accuracy, altitude, timestamp, readings }
   * Returns { promise, stop } so the UI can "use this reading now".
   */
  function capture(opts) {
    opts = opts || {};
    const target = opts.target || 15;
    const maxWait = opts.maxWait || 25000;
    let watchId = null, timer = null, settleTimer = null, best = null, readings = 0, done = false;
    let resolveFn, rejectFn;
    const promise = new Promise((res, rej) => { resolveFn = res; rejectFn = rej; });
    const started = Date.now();

    const finish = (err) => {
      if (done) return; done = true;
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      clearTimeout(timer); clearTimeout(settleTimer);
      const out = best || staleBest;
      if (out) resolveFn(out); else rejectFn(new Error(why(err)));
    };

    if (!('geolocation' in navigator)) { rejectFn(new Error('This browser does not support location. Use Chrome, Edge or Safari.')); return { promise, stop() {} }; }
    if (!window.isSecureContext) { rejectFn(new Error(why())); return { promise, stop() {} }; }

    let lastErr = null, lastTs = 0, staleBest = null;
    watchId = navigator.geolocation.watchPosition(pos => {
      const c = pos.coords;
      if (!isFinite(c.latitude) || !isFinite(c.longitude) || (c.latitude === 0 && c.longitude === 0)) return;
      const fix = { lat: +c.latitude.toFixed(6), lng: +c.longitude.toFixed(6), accuracy: Math.round(c.accuracy), altitude: c.altitude, timestamp: pos.timestamp };
      // A cached fix (taken before we asked) is only a fallback. Readings whose timestamps keep
      // advancing are live even if the device clock is skewed.
      const fresh = !pos.timestamp || pos.timestamp >= started - 3000 || (lastTs && pos.timestamp > lastTs);
      lastTs = pos.timestamp || lastTs;
      readings++;
      if (!fresh) {
        if (!staleBest || fix.accuracy < staleBest.accuracy) staleBest = fix;
        opts.onProgress && opts.onProgress(Object.assign({ readings }, best || staleBest), readings);
        return;
      }
      if (!best || fix.accuracy < best.accuracy) best = fix;
      best.readings = readings;
      opts.onProgress && opts.onProgress(best, readings);
      // good enough: wait a moment for a possibly better reading, then stop
      if (best.accuracy <= target && !settleTimer) settleTimer = setTimeout(() => finish(), 2500);
    }, err => {
      lastErr = err;
      if (err.code === 1) finish(err); // permission denied: stop immediately
      // timeouts / unavailable: keep watching until maxWait
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: maxWait });

    timer = setTimeout(() => finish(lastErr || { code: 3 }), maxWait);
    return { promise, stop: () => finish(lastErr) };
  }

  /** Reverse geocode → { address, village, district, state } (free, no key). Never throws. */
  async function reverse(lat, lng) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000);
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=' + lat + '&lon=' + lng, { signal: ctl.signal, headers: { Accept: 'application/json' } });
      if (r.ok) {
        const j = await r.json(); const a = j.address || {};
        return {
          address: j.display_name || '',
          village: a.village || a.hamlet || a.town || a.suburb || a.city_district || a.city || '',
          district: a.state_district || a.county || '',
          state: a.state || '',
        };
      }
    } catch (e) { /* fall through */ } finally { clearTimeout(t); }
    try {
      const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en&latitude=' + lat + '&longitude=' + lng);
      if (r.ok) {
        const j = await r.json();
        return { address: [j.locality, j.city, j.principalSubdivision, j.countryName].filter(Boolean).join(', '), village: j.locality || j.city || '', district: j.city || '', state: j.principalSubdivision || '' };
      }
    } catch (e) { /* ignore */ }
    return { address: '', village: '', district: '', state: '' };
  }

  function quality(acc) {
    if (acc == null) return { label: '', pct: 0, cls: '' };
    if (acc <= 10) return { label: 'Excellent', pct: 100, cls: 'good' };
    if (acc <= 25) return { label: 'Good', pct: 82, cls: 'good' };
    if (acc <= 60) return { label: 'Fair', pct: 55, cls: 'weak' };
    if (acc <= 200) return { label: 'Weak', pct: 30, cls: 'weak' };
    return { label: 'Very weak (Wi-Fi/tower estimate)', pct: 12, cls: 'weak' };
  }

  function embedMap(lat, lng) {
    const d = 0.004;
    return 'https://www.openstreetmap.org/export/embed.html?bbox=' + (lng - d) + '%2C' + (lat - d) + '%2C' + (lng + d) + '%2C' + (lat + d) + '&layer=mapnik';
  }

  window.Geo = { capture, reverse, quality, permissionState, embedMap, why };
})();
