// Money Ledger service worker: keeps the app usable with no network.
// The shell is precached on install. Same-origin files are cached as they are used,
// and the OCR engine plus its language data (other origins) are cached after the
// first online use, so a screenshot can still be read on a later offline run.
const CACHE = 'money-ledger-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  // Opening the app: take the fresh page when the network answers, and keep a
  // copy for offline. Serving the cached page first would freeze the app at the
  // version that was installed, so a fix shipped later would never reach anyone.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
        return response;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      }))
    );
    return;
  }

  // The OCR engine (jsdelivr) and the "upi" language data are on other origins.
  // Serve a cached copy when there is one and refresh it in the background.
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(request).then((hit) => {
      const network = fetch(request).then((response) => {
        if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone());
        return response;
      }).catch(() => hit);
      return hit || network;
    }))
  );
});
