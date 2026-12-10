/* Kaizen United FC — Club Manager · offline service worker
   Strategy: precache the app shell; cache-first for same-origin GET requests. */
const CACHE = 'kufc-app-v4';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/firebase-init.js',
  './js/access.js',
  './js/seed.js',
  './js/app.js',
  './js/views-a.js',
  './js/views-b.js',
  './js/views-c.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // WhatsApp/YouTube links pass through
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
