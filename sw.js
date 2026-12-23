// Damit sich die Liste auch im Laden ohne Empfang öffnen lässt.
const CACHE = 'einkaufsliste';
const NETWORK_TIMEOUT_MS = 2500;
const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/entry.js',
  'js/list.js',
  'js/storage.js',
  'js/toast.js',
  'js/view.js',
  'fonts/sofia-sans-condensed-latin-wght-normal.woff2',
  'fonts/sofia-sans-condensed-latin-ext-wght-normal.woff2',
  'icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function fromNetwork(request) {
  const response = await fetch(request);
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

// Zuerst das Netz, damit eine neue Fassung sofort ankommt. Bei schwachem Empfang
// springt nach kurzer Wartezeit die gespeicherte Fassung ein.
async function respond(event) {
  const network = fromNetwork(event.request);
  event.waitUntil(network.catch(() => {}));

  const timeout = new Promise((resolve) => { setTimeout(resolve, NETWORK_TIMEOUT_MS); });
  const fresh = await Promise.race([network.catch(() => {}), timeout]);
  if (fresh) return fresh;

  const cached = await (await caches.open(CACHE)).match(event.request, { ignoreSearch: true });
  return cached ?? network;
}

self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  if (method === 'GET' && url.startsWith(self.registration.scope)) event.respondWith(respond(event));
});
