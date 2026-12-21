// Cache de l'appli pour un démarrage rapide ; les données restent en ligne (Supabase).
const CACHE = 'collection-v9';
const DATA = 'catalogue-v1';
const SHELL = ['./', './index.html', './config.js', './noms.json', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Fichiers de l'appli : réseau d'abord, cache si hors ligne
  if (u.origin === location.origin) {
    // no-cache : toujours revalider auprès de GitHub Pages (sinon le cache HTTP de 10 min sert une ancienne version)
    e.respondWith(fetch(e.request.url, {cache: 'no-cache', credentials: 'same-origin'}).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  // Catalogue des cartes (2 Mo) : copie locale tout de suite, mise à jour en arrière-plan
  if (u.hostname === 'api.tcgdex.net' && /^\/v2\/[^/]+\/(cards|sets)$/.test(u.pathname)) {
    e.respondWith(caches.open(DATA).then(c => c.match(e.request).then(m => {
      const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
      if (m) { e.waitUntil(net.catch(() => {})); return m; }
      return net;
    })));
    return;
  }
  // Images des cartes : cache d'abord
  if (u.hostname === 'assets.tcgdex.net' || u.pathname.includes('/storage/v1/object/public/')) {
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })));
  }
});
