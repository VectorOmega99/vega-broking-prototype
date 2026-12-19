/* Vega prototype — service worker: network first, cached copy when offline */
const CACHE = 'vega-v7';
const SHELL = ['./', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'backend/bus.js', 'backend/services.js', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['core', 'data', 'market', 'options', 'commodity', 'store', 'mf', 'risk', 'views-commodity', 'views-mf', 'views-risk', 'charts', 'ui', 'orderpad', 'views-home', 'views-stock', 'views-portfolio', 'views-fno', 'views-invest', 'views-screener', 'views-tools', 'views-mtf', 'views-more', 'views-support', 'link', 'guide', 'pwa', 'app'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
