/// <reference lib="webworker" />
// 极简 Service Worker：静态资源 cache-first，页面导航 network-first
const CACHE = 'erhu-helper-v1'
const ASSET_EXT = /\.(js|css|png|jpg|jpeg|svg|woff2?|webmanifest)$/i

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return

  // 页面导航：网络优先
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request).then((r) => r || Response.error())))
    return
  }

  // 静态资源：缓存优先，回源后写入缓存
  if (ASSET_EXT.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then(
        (cached) =>
          cached ||
          fetch(e.request).then((resp) => {
            if (resp.ok) {
              const clone = resp.clone()
              caches.open(CACHE).then((c) => c.put(e.request, clone))
            }
            return resp
          }),
      ),
    )
  }
})
