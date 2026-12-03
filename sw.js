var CACHE = "ss-class-v22";
var SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = req.url || "";
  if (
    /firestore\.googleapis\.com|identitytoolkit|securetoken|cloudinary\.com/i.test(
      url,
    )
  )
    return;
  var sameOrigin = url.startsWith(self.location.origin);
  var staticCdn = /^https:\/\/(www\.gstatic\.com|cdnjs\.cloudflare\.com)\//.test(url);
  if (sameOrigin || staticCdn) {
    e.respondWith(
      caches.match(req).then((cached) => {
        var net = fetch(req)
          .then((res) => {
            if (res && (res.status === 200 || res.type === "opaque")) {
              var copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached || (req.mode === "navigate" ? caches.match("./index.html") : undefined));
        return cached || net;
      }),
    );
    return;
  }
  e.respondWith(fetch(req).catch(() => caches.match(req)));
});

self.addEventListener("push", (e) => {
  var payload = {};
  try {
    payload = e.data ? e.data.json() : {};
  } catch (_) {}
  var info = payload.notification || payload.data || {};
  var title = info.title || "SS Class 2.0";
  var body = info.body || "You have a new update.";
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      data: { url: "./" },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (var c of list) {
          if ("focus" in c) return c.focus();
        }
        if (clients.openWindow) return clients.openWindow("./");
      }),
  );
});
