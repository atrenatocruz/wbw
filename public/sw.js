// Service worker mínimo: deixa instalar a app e mostra a última versão da página se não houver rede
const CACHE = 'pda-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copia = r.clone()
        caches.open(CACHE).then((c) => c.put('/', copia))
        return r
      })
      .catch(() => caches.match('/')),
  )
})
