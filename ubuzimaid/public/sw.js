// Minimal service worker. It caches nothing and lets every request through to
// the network untouched; its only job is to exist, because a browser only
// offers to install a site once it is served by a service worker.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // No respondWith: the browser performs the request exactly as it would
  // without a service worker.
});