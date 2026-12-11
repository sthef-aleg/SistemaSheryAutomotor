// Service worker del sistema (/admin): permite instalarlo como app y abrirlo
// aunque la conexión sea mala. Los datos los cachea Firestore por su cuenta.
const CACHE = 'shery-admin-v2';
const SHELL = ['/admin', '/logo.png', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // Pantallas: primero la red (siempre la versión nueva), si falla la copia guardada.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('/admin', copy));
          return res;
        })
        .catch(() => caches.match('/admin'))
    );
    return;
  }

  // Archivos con hash de Vite (/assets/...): no cambian, se guardan al primer uso.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
  }
});
