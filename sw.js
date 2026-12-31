/* sw.js - offline shell. Bump VERSION when you change any file. */
const VERSION = 'farm-v29';
const SHELL = ['./', 'index.html', 'styles.css', 'appearance.css', 'data.js', 'engine.js', 'app-core.js', 'app-ui.js', 'app-manager.js', 'extra.js', 'extra-ops.js', 'extra-admin.js', 'extra-polish.js', 'extra-settings.js', 'extra-icons.js', 'extra-review.js', 'extra-money.js', 'extra-safety.js', 'extra-review-ui.js', 'extra-calendar.js', 'extra-fix.js', 'extra-nav.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(e.request, c)); } return r; })
      .catch(() => hit || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()));
    return hit || net;
  }));
});
