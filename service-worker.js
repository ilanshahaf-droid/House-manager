const CACHE_NAME = 'household-app-v63';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './quick-add.html',
  './quickadd-manifest.json',
  './quickadd-icon-192.png',
  './quickadd-icon-512.png',
  './quickadd-icon-512-maskable.png',
  './shortcut-main.png',
  './shortcut-fav1.png',
  './shortcut-fav2.png'
];

// Libraries from other sites that the app needs to start (pinned versions — they never change).
const EXTERNAL = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        // {cache:'reload'}: take fresh copies from the server, never from the browser's HTTP cache
        APP_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {}))
          .concat(EXTERNAL.map((url) => cache.add(new Request(url, { mode: 'cors' })).catch(() => {})))
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Cache-first: the app opens instantly from this phone's copy, with no waiting on the network.
// Updates still arrive: each release changes CACHE_NAME, so the browser installs this worker again
// (it checks service-worker.js on every launch), which downloads the new files and reloads the app.
const isCacheable = (url) =>
  url.origin === self.location.origin ||
  EXTERNAL.includes(url.href) ||
  url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!isCacheable(url)) return;          // Supabase data and everything else: straight to the network
  const sameOrigin = url.origin === self.location.origin;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // pages are matched without their ?open=… part, so shortcuts open from the cache too
    const cached = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (cached) return cached;
    try {
      const res = await fetch(req, sameOrigin ? { cache: 'no-store' } : undefined);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (e) {
      if (req.mode === 'navigate') { const page = await cache.match('./index.html'); if (page) return page; }
      throw e;
    }
  })());
});

// ---- Push notifications: "someone added items to a shared list" ----
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = wins.filter((c) => c.visibilityState === 'visible');
    if (visible.length && d.row_id) {
      // the app is open on screen — let it show its own small message instead of a system notification
      visible.forEach((c) => c.postMessage({ type: 'push-added', data: d }));
      return;
    }
    await self.registration.showNotification(d.title || 'Buy the way', {
      body: d.body || '',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      dir: 'rtl',
      lang: 'he',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      data: { url: d.url || './', row_id: d.row_id || null, list_id: d.list_id || null }
    });
  })());
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = new URL(data.url || './', self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (!c) return self.clients.openWindow(url);
    try { await c.focus(); } catch (e) {}
    if (!data.list_id) return;
    // ask the open app to show the list; if it doesn't answer (frozen in the background), load the list's address
    const answered = await new Promise((resolve) => {
      const ch = new MessageChannel();
      const t = setTimeout(() => resolve(false), 1500);
      ch.port1.onmessage = () => { clearTimeout(t); resolve(true); };
      try { c.postMessage({ type: 'open-list', row_id: data.row_id, list_id: data.list_id }, [ch.port2]); } catch (e) { clearTimeout(t); resolve(false); }
    });
    if (!answered && 'navigate' in c) { try { await c.navigate(url); } catch (e) { return self.clients.openWindow(url); } }
  })());
});
