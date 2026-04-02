/* ═══════════════════════════════════════════
   CALCX — sw.js  (Service Worker)
   Caches all app files so it works offline.
   ═══════════════════════════════════════════ */

// Cache name — change the version number any time you update your files
// e.g. 'calcx-v2', 'calcx-v3' — this forces the old cache to be replaced
const CACHE_NAME = 'calcx-v1';

// Every file your app needs to work — list them all here
const FILES_TO_CACHE = [
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

/* ─── INSTALL ───────────────────────────────
   Runs once when the service worker is first
   registered. Downloads and saves all files
   into the cache.
─────────────────────────────────────────── */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app files...');
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  // Activate immediately without waiting for old tabs to close
  self.skipWaiting();
});

/* ─── ACTIVATE ──────────────────────────────
   Runs after install. Deletes any old caches
   from previous versions of the app.
─────────────────────────────────────────── */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME) // find old caches
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);           // delete them
          })
      );
    })
  );
  // Take control of all open pages immediately
  self.clients.claim();
});

/* ─── FETCH ─────────────────────────────────
   Intercepts every network request the app
   makes. Serves files from the cache first.
   Falls back to the network if not cached.
─────────────────────────────────────────── */
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // If we have it in cache — return it immediately (no internet needed)
      if (cachedResponse) {
        return cachedResponse;
      }
      // Otherwise try the network
      return fetch(event.request).catch(() => {
        // If network also fails (truly offline) and it's a page request,
        // return the main index.html as fallback
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});