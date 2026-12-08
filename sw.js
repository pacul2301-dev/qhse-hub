/* sw.js — Service worker QHSE Hub: shell offline (cache-first + perbarui di latar), halaman jatuh ke index.html saat offline.
   Panggilan ke backend (GAS), Google Sign-In, dan origin lain TIDAK pernah di-cache. Naikkan VERSI untuk memaksa pembaruan. */
const VERSI = 'qhse-v1.0.0';
const SHELL = ['./', 'index.html', 'manifest.json', 'css/style.css', 'js/config.js', 'js/api.js', 'js/ui.js', 'js/xlsx-mini.js', 'js/docs.js', 'js/app.js',
  'js/pages/common.js', 'js/pages/home.js', 'js/pages/report.js', 'js/pages/inspect.js', 'js/pages/approvals.js', 'js/pages/dashboard.js', 'js/pages/ncr.js', 'js/pages/trace.js', 'js/pages/ptw.js', 'js/pages/sn.js', 'js/pages/env.js', 'js/pages/data.js', 'js/pages/audit.js', 'js/pages/settings.js', 'js/pages/verify.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(function () { return caches.match('index.html'); })); return; }
  e.respondWith(caches.open(VERSI).then(function (c) {
    return c.match(r).then(function (hit) {
      const net = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
