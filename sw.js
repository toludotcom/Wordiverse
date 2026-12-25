// Keeps a copy of the site on the device so it opens without internet. Always tries for the newest version first.
const NAME = 'wordiverse-1';
const FILES = ['./', 'index.html', 'style.css', 'base.js', 'pages.js', 'app.js', 'content/french.js', 'guide.html', 'manifest.webmanifest', 'fonts/cardo.woff', 'fonts/instrument-sans.woff2', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('wordiverse-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(NAME).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
