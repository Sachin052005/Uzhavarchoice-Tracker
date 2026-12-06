/* Uzhavar Choice — service worker: offline app shell, never caches API calls */
const VERSION = 'uc-v1.0.7';
const SHELL = [
  './', 'index.html', 'admin.html', 'employee.html', 'set-password.html', 'manifest.webmanifest',
  'assets/css/app.css',
  'assets/js/config.js', 'assets/js/core.js', 'assets/js/api.js', 'assets/js/widgets.js', 'assets/js/geo.js', 'assets/js/export.js',
  'assets/js/login.js', 'assets/js/setpw.js', 'assets/js/admin.js', 'assets/js/employee.js',
  'assets/img/logo.png', 'assets/img/mark.png', 'assets/img/cursor.png',
  'assets/img/icons/icon-192.png', 'assets/img/icons/icon-512.png', 'assets/img/icons/favicon-32.png', 'assets/img/icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return; // API, maps, geocoding: always network
  if (url.pathname.startsWith('/api')) return; // backend API: never cache
  if (url.pathname.endsWith('set-password.html')) return; // token pages: always fresh
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/config.js')) {
    // network first for pages + config so updates show immediately
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
    return;
  }
  // stale-while-revalidate for static assets
  e.respondWith(caches.match(req).then(cached => {
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; }).catch(() => cached);
    return cached || net;
  }));
});
