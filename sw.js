// Service worker : permet à l'app de marcher même sans internet.
// Stratégie "réseau d'abord" : quand il y a internet, tu vois toujours la dernière version
// (donc tes modifications apparaissent tout de suite). Sans internet, on utilise la copie gardée.
const V = 'gounass-voyage-v1';
const FICHIERS = ['./', 'index.html', 'css/style.css', 'js/app.js', 'manifest.webmanifest',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FICHIERS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const copie = r.clone(); caches.open(V).then(c => c.put(e.request, copie)).catch(() => {}); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
