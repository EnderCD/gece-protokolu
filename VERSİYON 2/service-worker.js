const CACHE_PREFIX = 'gece-protokolu-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v42';
const APP_SHELL = [
  './', './index.html', './manifest.webmanifest', './assets/nexus-icon.svg',
  './assets/siberpunk-wallpaper.png', './assets/earth.jpg', './assets/three.min.js', './assets/kode-mono.ttf'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    // The root bundle embeds these files, while dist/index.html loads them separately.
    await Promise.allSettled(['./styles.css', './levels.js', './interpreter.js', './game.js'].map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function videoRange(request, cached) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range'));
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const video = await cached.blob();
  const from = match[1] ? Number(match[1]) : Math.max(0, video.size - Number(match[2]));
  const to = match[1] && match[2] ? Math.min(Number(match[2]), video.size - 1) : video.size - 1;
  if (from > to || from >= video.size) return new Response(null, {
    status: 416, headers: { 'Content-Range': `bytes */${video.size}` }
  });
  return new Response(video.slice(from, to + 1), { status: 206, headers: {
    'Content-Type': 'video/mp4',
    'Content-Range': `bytes ${from}-${to}/${video.size}`,
    'Content-Length': String(to - from + 1),
    'Accept-Ranges': 'bytes'
  }});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (request.mode === 'navigate') {
      try { return await fetch(request); } catch (_) {
        return (await cache.match(request)) || (await cache.match('./index.html'));
      }
    }
    const cached = await cache.match(request);
    if (cached && request.headers.has('Range') && new URL(request.url).pathname.endsWith('.mp4')) {
      return videoRange(request, cached);
    }
    return cached || fetch(request);
  })());
});
