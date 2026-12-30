/* =====================================================================
   Notestory — Offline-First Local App Service Worker
   Caches the full app shell and ES modules for instant offline use.
   ===================================================================== */

const CACHE_NAME = 'notestory-app-v50';

const APP_SHELL = [
  './',
  './index.html',
  './css/base.css',
  './css/cover-studio.css',
  './css/hubs-dialogs.css',
  './css/book-street.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './js/account.js',
  './js/book-cover-card.js',
  './js/book-street.js',
  './js/catalog.js',
  './js/comments.js',
  './js/constants.js',
  './js/cover-emblems.js',
  './js/cover-stage-art.js',
  './js/cover-studio.js',
  './js/currently-reading.js',
  './js/discover-hubs.js',
  './js/editor.js',
  './js/events-cover.js',
  './js/events.js',
  './js/export-backup.js',
  './js/fireworks.js',
  './js/i18n-en.js',
  './js/i18n.js',
  './js/layout.js',
  './js/local-db.js',
  './js/main.js',
  './js/markdown.js',
  './js/notes.js',
  './js/notestory-format.js',
  './js/reader-audio.js',
  './js/sample-data.js',
  './js/social.js',
  './js/state.js',
  './js/storage.js',
  './js/story-dialogs.js',
  './js/street-audio.js',
  './js/street/data.js',
  './js/street/physics.js',
  './js/street/realtime.js',
  './js/street/sky-weather.js',
  './js/street/static-cache.js',
  './js/translate.js',
  './js/utils.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Only cache same-origin static app shell assets
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Network-first with offline cache fallback so edits reflect immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
