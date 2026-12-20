// ABC Tipping Guide — Service Worker
// Caches all pages and assets for full offline support

const CACHE_NAME = 'abc-tipping-v22';

const PAGES_TO_CACHE = [
  '/',
  '/blog',
  '/blog-aruba-tipping-guide',
  '/blog-bonaire-tipping-guide',
  '/blog-curacao-tipping-guide',
  '/blog-aruba-cash-to-bring',
  '/blog-aruba-cruise-tipping',
  '/blog-curacao-cash-and-currency',
  '/blog-curacao-cruise-tipping',
  '/blog-bonaire-cash-to-bring',
  '/blog-bonaire-cruise-tipping',
  '/blog-bonaire-dive-master-tipping',
  '/privacy',
  '/install.js',
  '/signup.js',
  '/mini-calc.js',
  '/site-v2.css',
  '/images/cheat-sheet-thumb.webp',
  '/favicon.svg',
  '/favicon-192.png',
  '/manifest.json',
];

// Install — cache all pages immediately
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PAGES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Activate — delete old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch — pages network-first, other files cache-first
self.addEventListener('fetch', e => {
  // Skip non-GET requests and external APIs
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname.includes('workers.dev')) return;
  if (url.hostname.includes('ipapi.co')) return;
  if (url.hostname.includes('google.com')) return;
  if (url.hostname.includes('googleapis.com')) return;
  if (url.hostname.includes('gstatic.com')) return;

  if (url.origin !== self.location.origin) return;

  // Pages: network first, so visitors always get the latest version.
  // Cache is only used when offline.
  if (e.request.mode === 'navigate' || e.request.destination === 'document') {
    e.respondWith(
      fetch(e.request).then(response => {
        if (response.ok && !response.redirected) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() =>
        caches.match(e.request, { ignoreSearch: true }).then(cached => cached || caches.match('/'))
      )
    );
    return;
  }

  // Images, icons etc.: cache first, fall back to network.
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});
