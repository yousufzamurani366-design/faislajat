const CACHE = "mso-faislajat-v2";
const FILES = ["./", "./index.html", "./manifest.json", "./font.ttf",
  "./letterhead_central.jpg", "./icon-192.png", "./icon-512.png"];

// Install: save each file separately, so one slow file does not stop the others.
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) {
      try { await c.add(f); } catch (err) { /* try again on next visit */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Pages: online -> newest copy and save it; offline -> saved copy.
// Other files: saved copy first, otherwise download and save.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const isPage = e.request.mode === "navigate" || e.request.destination === "document";
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (isPage) {
      try {
        const resp = await fetch(e.request);
        c.put("./index.html", resp.clone());
        return resp;
      } catch (err) {
        return (await c.match("./index.html")) || (await c.match("./")) || Response.error();
      }
    }
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const resp = await fetch(e.request);
      if (resp.ok) c.put(e.request, resp.clone());
      return resp;
    } catch (err) {
      return Response.error();
    }
  })());
});
