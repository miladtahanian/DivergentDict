/* Divergent service worker — progressive offline support. */
const CACHE_VERSION = "divergent-v3";
// Works both at the domain root and under a sub-path (GitHub Pages project sites).
const BASE = self.location.pathname.replace(/\/sw\.js$/, "");
const PRECACHE = [
  `${BASE}/offline.html`,
  `${BASE}/manifest.webmanifest`,
  `${BASE}/icons/icon.svg`,
  `${BASE}/icons/icon-192.png`,
  `${BASE}/icons/icon-512.png`,
  `${BASE}/icons/apple-touch-icon.png`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isCacheableAsset(url) {
  return (
    url.pathname.startsWith(`${BASE}/_next/static/`) ||
    url.pathname.startsWith(`${BASE}/icons/`) ||
    url.pathname === `${BASE}/manifest.webmanifest` ||
    url.pathname === `${BASE}/offline.html`
  );
}

function isSensitivePath(url) {
  return (
    url.pathname.startsWith(`${BASE}/auth/`) ||
    url.pathname.startsWith(`${BASE}/login`) ||
    url.pathname.startsWith(`${BASE}/register`) ||
    url.pathname.startsWith(`${BASE}/forgot-password`) ||
    url.pathname.startsWith(`${BASE}/reset-password`)
  );
}

function isPublicPage(url) {
  return (
    url.pathname === `${BASE}/` ||
    url.pathname === `${BASE}/about/` ||
    url.pathname === `${BASE}/setup/`
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isSensitivePath(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          // Only public pages are cached. Authenticated HTML may contain
          // private learner data and must never be replayed to another user.
          if (
            response &&
            response.ok &&
            response.type === "basic" &&
            isPublicPage(url)
          ) {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          if (isPublicPage(url)) {
            const cached = await caches.match(request, { ignoreSearch: true });
            if (cached) return cached;
          }
          const offline = await caches.match(`${BASE}/offline.html`);
          return (
            offline ||
            new Response("Offline", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith(`${BASE}/_next/static/`)) {
    // Next.js assets are content-hashed in production but unhashed in dev.
    // Always prefer the live response (falling back to cache when offline) so
    // a stale worker can never pair old chunks with a fresh page.
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        try {
          const response = await fetch(request);
          if (response && response.ok && response.type === "basic") {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          return (
            cached ||
            new Response("", { status: 504, statusText: "Offline" })
          );
        }
      })(),
    );
    return;
  }

  if (isCacheableAsset(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(request, response.clone()).catch(() => undefined);
          }
          return response;
        } catch {
          return (
            cached ||
            new Response("", { status: 504, statusText: "Offline" })
          );
        }
      })(),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
