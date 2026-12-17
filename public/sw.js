// Offline support and safe updates for the Knowledge Hub.
// The build stamps VERSION below with a new value on every release, so the
// browser sees a new service worker and offers the update to the user.
const VERSION = "__BUILD_ID__";
const CACHE = `tgc-hub-${VERSION}`;
const SHELL = ["/", "/event-day", "/brand/logo-horizontal-navy.png"];

self.addEventListener("install", (event) => {
  // Do not skipWaiting here: the page asks the user when the new build is ready,
  // so an open tab never mixes two builds.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "VERSION" && event.source) {
    event.source.postMessage({ type: "VERSION", version: VERSION });
  }
});

// Push alerts from the Hub: shown even when the app is closed.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "The Gathering & Co.", body: event.data ? event.data.text() : "You have a new notice." };
  }
  const title = data.title || "The Gathering & Co. Knowledge Hub";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon.png",
      badge: "/icon.png",
      tag: data.tag || title,
      data: { link: data.link || "/dashboard" },
    }),
  );
});

// Device alerts: open the record the notice is about.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(new URL(link, self.location.origin).href);
          return client.focus();
        }
      }
      return self.clients.openWindow(link);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pages: network first, fall back to the cached app shell.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname === "/event-day" ? "/event-day" : "/", copy));
          return res;
        })
        .catch(() => caches.match(url.pathname === "/event-day" ? "/event-day" : "/").then((r) => r || caches.match("/"))),
    );
    return;
  }
  // Built assets and brand files: cache first. Every build has new file names,
  // so a stale file is never served for a new page.
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/brand/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});
