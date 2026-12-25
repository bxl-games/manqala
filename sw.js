// Change VERSION when you edit the game, so installed copies refresh their offline files.
const VERSION = 'manqala-c6879bbd81';
const CORE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700&display=swap';

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  await cache.addAll(CORE);
  try { // the font is optional: the game falls back to a system font
    const res = await fetch(FONT_CSS);
    const css = await res.clone().text();
    await cache.put(FONT_CSS, res);
    await cache.addAll([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]));
  } catch (err) {}
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('manqala-') && key !== VERSION) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') { // newest version when online, saved copy when offline
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await fetch(req);
        if (res.ok && new URL(req.url).pathname === new URL('./', self.location).pathname) await cache.put('./', res.clone());
        return res;
      } catch (err) { return (await cache.match('./')) || Response.error(); }
    })());
    return;
  }
  e.respondWith(caches.match(req, {ignoreVary: true}).then(hit => hit || fetch(req)));
});
