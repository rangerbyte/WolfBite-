// Permite usar la app sin cobertura. Subir el número de versión al cambiar cualquier archivo.
const PRE = 'informelobo-', C = PRE + 'v1.3';
const FILES = ['./', './index.html', './parte.html', './estilo.css', './impreso.js', './comun.js', './qr.js', './municipios.js', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // Solo borra versiones antiguas de ESTA app (en el mismo sitio puede estar también Fleetnote)
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PRE) && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// Primero lo guardado: con mala cobertura abre al instante
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
