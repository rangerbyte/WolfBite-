// Permite usar la app sin cobertura. Subir el número de versión al cambiar cualquier archivo.
const PRE = 'informelobo-', C = PRE + 'v1.6';
// El lector de crotales pesa 7 MB y va aparte: así no se vuelve a descargar con cada versión (lo guarda crotal.js)
const LECTOR = PRE + 'lector-7';
const FILES = ['./', './index.html', './parte.html', './estilo.css', './impreso.js', './comun.js', './qr.js', './municipios.js', './crotal.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // Solo borra versiones antiguas de ESTA app (en el mismo sitio puede estar también Fleetnote)
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PRE) && n !== C && n !== LECTOR).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// Primero lo guardado: con mala cobertura abre al instante
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.startsWith(new URL('lector/', self.registration.scope).href)) {
    e.respondWith(caches.open(LECTOR).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
