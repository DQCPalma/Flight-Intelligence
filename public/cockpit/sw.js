const CACHE = "flight-intelligence-v18.12";
const CORE = ["./", "./index.html", "./companion.html", "./app.css", "./app.js", "./data.js", "./i18n.js", "./core/store.js", "./core/airport-intelligence.js", "./core/universal-import.js", "./core/logbook-import.js", "./core/roster-store.js", "./core/roster-view.js", "./core/flight-detail.js", "./core/export-service.js", "./core/roster-import.js", "./core/profile.js", "./vendor/xlsx.full.min.js", "./vendor/jspdf.umd.min.js", "./vendor/pdf.min.mjs", "./vendor/pdf.worker.min.mjs", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === "navigate" || requestUrl.pathname.endsWith("/data.js") || requestUrl.pathname.endsWith(".js")) {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match(event.request).then(hit => hit || caches.match("./index.html"))));
    return;
  }

  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  })));
});
