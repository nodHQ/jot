/* Only explicitly downloaded article snapshots and their assets are stored. */
const PAGES = "jot-offline-pages-v1",
  ASSETS = "jot-offline-assets-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/editor") ||
    url.pathname.startsWith("/settings") ||
    url.pathname.startsWith("/auth/")
  )
    return;
  if (request.mode === "navigate") {
    if (
      url.origin !== self.location.origin ||
      !(url.pathname === "/offline" || /^\/@[^/]+\/[^/]+$/.test(url.pathname))
    )
      return;
    event.respondWith(
      fetch(request).catch(async () => {
        const saved = await (await caches.open(PAGES)).match(url.pathname);
        if (saved) return saved;
        const shell = await (await caches.open(ASSETS)).match("/offline");
        return (
          shell ||
          new Response("Reconnect to download articles for offline reading.", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          })
        );
      }),
    );
    return;
  }
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await (await caches.open(ASSETS)).match(request);
      return cached || Response.error();
    }),
  );
});
