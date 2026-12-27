/* global self, caches, Request, URL, fetch, PRECACHE, RELEASE */
const prefix = 'agenda-eduardo-shell-'
const name = prefix + RELEASE

self.addEventListener('install', event => {
  // addAll confirma el lote completo. El navegador comprueba la integridad de cada recurso.
  event.waitUntil(caches.open(name).then(cache => cache.addAll(
    Object.entries(PRECACHE).map(([path, integrity]) => new Request(new URL(path, self.location.origin), {
      cache: 'reload', integrity, redirect: 'error'
    }))
  )))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)))
  })())
})

self.addEventListener('message', event => {
  if (event.data !== 'activate-agenda') return
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (windows.some(client => client.id !== event.source.id)) {
      event.source.postMessage('agenda-other-windows')
      return
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = request.mode === 'navigate' && url.pathname === '/' ? '/index.html' : url.pathname
  if (!Object.hasOwn(PRECACHE, path) || (url.search && request.mode !== 'navigate')) return
  event.respondWith((async () => {
    const cache = await caches.open(name)
    return await cache.match(path) || fetch(request)
  })())
})
