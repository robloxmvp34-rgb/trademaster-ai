/* TradeMaster AI service worker: offline support without serving stale updates.
 * - Pages (navigations): network first, cached copy only when offline.
 * - Hashed build assets (/_next/static) and icons: cache first (their names change when content changes).
 * - Everything else same-origin: stale-while-revalidate.
 * - Cross-origin requests (market data, YouTube) are never cached here. */
const CACHE = "tm-v3";
const SCOPE = new URL(self.registration.scope).pathname; // e.g. /trademaster-ai/

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([SCOPE]).catch(() => undefined)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// The page sends the URLs it loaded before this worker took control, so first-visit assets work offline too.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "cache-urls" || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => {
    try {
      const x = new URL(u);
      return x.origin === self.location.origin && x.pathname.startsWith(SCOPE) && !x.pathname.includes("/api/");
    } catch {
      return false;
    }
  });
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.add(u).catch(() => undefined)))));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.includes("/api/")) return;
  // Never cache Next.js router data (RSC payloads): a stale one from an older deploy can hang client navigation.
  if (url.pathname.endsWith("/version.json")) return; // update checks must always hit the network
  if (url.searchParams.has("_rsc") || req.headers.get("RSC") === "1" || url.pathname.endsWith(".txt")) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(SCOPE))),
    );
    return;
  }

  if (url.pathname.includes("/_next/static/") || /\.(png|svg|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});
