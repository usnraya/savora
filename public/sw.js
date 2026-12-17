// SAVORA service worker: offline fallback and Kabar push notifications.
// Pages and data always come from the network and are never cached here,
// so nothing personal stays on a shared device. Only the offline page and its icon are stored.
const CACHE = 'savora-offline-v1';
const OFFLINE = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE, '/icons/savora-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE)));
});

// Push (Kabar): always a short generic message; the content stays inside the app behind sign-in.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const url = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/app/kabar';
  const shown = self.registration.showNotification(typeof data.title === 'string' ? data.title : 'SAVORA', {
    body: typeof data.body === 'string' ? data.body : 'Ada kabar baru untukmu.',
    icon: '/icons/savora-192.png',
    badge: '/icons/savora-192.png',
    tag: typeof data.tag === 'string' ? data.tag : 'savora-kabar',
    lang: 'id',
    data: { url },
  });
  // Open SAVORA windows refresh their bell and menu dots right away.
  const told = self.clients.matchAll({ type: 'window' }).then((windows) => windows.forEach((w) => w.postMessage({ type: 'savora-kabar' })));
  event.waitUntil(Promise.all([shown, told]));
});

// Tapping opens Kabar in an open SAVORA window if there is one, otherwise a new one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/app/kabar', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
    if (open) {
      await open.focus();
      if ('navigate' in open) return open.navigate(target);
      return undefined;
    }
    return self.clients.openWindow(target);
  })());
});
