const ROOT = new URL("./", self.location.href).pathname;
const PREFIX = "robox:" + ROOT + ":", CACHE = PREFIX + "1.12";
const files = [
  "./",
  "index.html",
  "style.css",
  "art.js",
  "training.js",
  "facility.js",
  "game.js",
  "music.js",
  "editor.js",
  "engine.js",
  "manifest.webmanifest",
  "icon-192.png",
  "assets/kode-mono.ttf",
  "icon-512.png"
];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(c => c.addAll(files)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin)
    return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === "navigate") {
      try {
        return await fetch(event.request);
      } catch {
        return await cache.match("index.html");
      }
    }
    return await cache.match(event.request) || fetch(event.request);
  }));
});
