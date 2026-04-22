const CACHE_NAME = "lernpwa-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/css/styles.css",
  "./assets/js/main.js",
  "./assets/js/app.js",
  "./assets/js/model.js",
  "./assets/js/presenter.js",
  "./assets/js/view.js",
  "./assets/js/utils.js",
  "./data/questions.json",
  "./assets/icons/icon.svg",
  "./assets/vendor/katex/katex.min.css",
  "./assets/vendor/katex/katex.min.js",
  "./assets/vendor/vexflow/vexflow.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const isNavigationRequest = request.mode === "navigate";

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }

          return networkResponse;
        })
        .catch(() => {
          if (isNavigationRequest) {
            return caches.match("./index.html");
          }

          return Response.error();
        });
    })
  );
});
