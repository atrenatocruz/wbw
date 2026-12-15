// Service worker mínimo: deixa instalar a app e mostra a última versão da página se não houver rede
const CACHE = 'pda-v2'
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

// Avisos (web push)
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data.json() } catch { d = { titulo: 'PDA 26/27', texto: e.data?.text() } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'PDA 26/27', {
    body: d.texto || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: d.url || '/' },
    vibrate: [200, 100, 200],
  }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = e.notification.data?.url || '/'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0]
    if (c) return c.navigate(url).then((x) => (x || c).focus())
    return self.clients.openWindow(url)
  }))
})
