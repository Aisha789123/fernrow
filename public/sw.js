// Fernrow service worker: keeps the game playable offline after the first visit.
const CACHE = 'fernrow-v1';

async function precache() {
  const cache = await caches.open(CACHE);
  const response = await fetch('./', { cache: 'reload' });
  const html = await response.clone().text();
  await cache.put('./', response);
  // The built index.html names the hashed script and style files, so read them from there.
  const linked = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((url) => !/^[a-z]+:/i.test(url));
  // addAll fails on duplicates, and "/icon.svg" and "./icon.svg" are the same file.
  const urls = [...linked, './manifest.webmanifest', './icon.svg'].map(
    (url) => new URL(url, self.location.href).href,
  );
  await cache.addAll([...new Set(urls)]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

// Some servers add "Vary: Origin", and script tags with crossorigin send an Origin header that the
// precache requests did not, so without ignoreVary the cached files would not be found offline.
const MATCH_OPTIONS = { ignoreVary: true };

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put('./', response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return (await cache.match('./', MATCH_OPTIONS)) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, MATCH_OPTIONS);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  // Two requests for the same file can race here; the second put may fail and that is fine.
  if (response.ok) {
    await cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }
  // Pages come from the network first so updates arrive; files with a hash never change.
  event.respondWith(request.mode === 'navigate' ? networkFirst(request) : cacheFirst(request));
});
