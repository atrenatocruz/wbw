// Service worker: guarda a app para abrir sem rede e trata dos avisos (web push).
// A versão faz parte do nome das caches; ao mudar aqui, as antigas são apagadas.
const VERSAO = 'pda-v3'
const ESTATICOS = `${VERSAO}-estaticos`
const PAGINAS = `${VERSAO}-paginas`

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    // A página inicial fica guardada logo, com o JS e o CSS dela: na primeira visita
    // são pedidos antes de o service worker existir, e sem eles abria em branco
    try {
      const r = await fetch('/')
      if (r.ok) {
        const html = await r.clone().text()
        await (await caches.open(ESTATICOS)).addAll([...new Set(html.match(/\/assets\/[^"]+/g))])
        await (await caches.open(PAGINAS)).put('/', r)
      }
    } catch {}
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys()
    await Promise.all(nomes.filter((n) => !n.startsWith(VERSAO)).map((n) => caches.delete(n)))
    await self.clients.claim()
  })())
})

// Que pedidos vale a pena guardar
const cacheDe = (url) => {
  if (url.origin === location.origin) return ESTATICOS
  // Tipos de letra do Google: sem eles a app abre feia, mas abre
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return ESTATICOS
  return null
}

const semRede = () => new Response(
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
  '<title>PDA 26/27</title><body style="margin:0;background:#121010;color:#f3ead8;font-family:system-ui;' +
  'display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px">' +
  '<div><h1 style="font-size:22px;color:#d4a24c">Sem rede</h1>' +
  '<p>A app abre assim que voltares a ter ligação.</p></div>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
)

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return

  // Página: rede primeiro; sem rede, a última versão guardada
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req)
        if (r.ok) (await caches.open(PAGINAS)).put('/', r.clone())
        return r
      } catch {
        return (await caches.match('/')) || (await caches.match(req)) || semRede()
      }
    })())
    return
  }

  const nome = cacheDe(new URL(req.url))
  if (!nome) return

  // Ficheiros da app: serve a cópia e vai buscar a nova em segundo plano.
  // É isto que faltava: o index era guardado mas o JS e o CSS não, e a app abria em branco.
  e.respondWith((async () => {
    const c = await caches.open(nome)
    const guardado = await c.match(req, { ignoreVary: true }) // o pedido da página leva Origin, o da instalação não
    const daRede = fetch(req).then((r) => {
      if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone())
      return r
    }).catch(() => null)
    return guardado || (await daRede) || Response.error()
  })())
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
