/* Opens the game again without a connection, on a device that has been here before. Its reach is /play/ only: it answers
   for this folder and nothing else on torisudoku.com. The list and the version are written by web/tools/stamp.mjs; a new
   version is fetched whole in the background, then the old one goes. */
const V = '1cac8c9e96a1', FILES = ["./ar/","./data/library.json","./fonts/onest-400.woff2","./fonts/onest-500.woff2","./fonts/onest-600.woff2","./fonts/onest-700.woff2","./fonts/readex-400.woff2","./fonts/readex-500.woff2","./fonts/readex-600.woff2","./fonts/readex-700.woff2","./img/mark.svg","./","./js/bird.js","./js/board.js","./js/cloud.js","./js/config.js","./js/counts.js","./js/engine.js","./js/howto.js","./js/icons.js","./js/library.js","./js/main.js","./js/parts.js","./js/play.js","./js/settings.js","./js/store.js","./js/today.js","./js/words.js","./js/you.js","./play.css"];
const NAME = 'tori-play-' + V, HERE = new URL('./', self.location).pathname;
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('tori-play-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(HERE)) return;
  const page = e.request.mode === 'navigate', key = page ? HERE + (/\/ar\//.test(u.pathname) ? 'ar/' : '') : u.pathname;
  e.respondWith(caches.open(NAME).then(async c => { const hit = await c.match(key); if (hit) return hit; const r = await fetch(e.request); if (r.ok && !r.redirected && u.pathname.startsWith(HERE + 'data/')) c.put(key, r.clone()); return r; }));
});
