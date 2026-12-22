
const CACHE_NAME = "nizadspace-shell-v1";
const HOME_URL = "/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(HOME_URL, {
          cache: "reload",
        });

        if (response.ok) {
          await cache.put(HOME_URL, response);
        }
      } catch (error) {
        // A instalação não deve falhar por falta de internet.
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter((key) => key.startsWith("nizadspace-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(HOME_URL, response.clone());
          }

          return response;
        } catch (error) {
          const cache = await caches.open(CACHE_NAME);
          const offlinePage = await cache.match(HOME_URL);

          if (offlinePage) {
            return offlinePage;
          }

          return new Response(
            "Sem ligação à internet. Volta a tentar quando estiveres online.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8",
              },
            }
          );
        }
      })()
    );
  }
});
