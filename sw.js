// Settlement Engine — opens from the browser's saved copy, then refreshes it in the background (GitHub Pages can take 40 s+)
const C = 'se-v2', CDN = 'https://cdn.jsdelivr.net';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || (u.origin !== location.origin && u.origin !== CDN) || /version\.txt$/.test(u.pathname)) return;
  const nav = q.mode === 'navigate';
  // pages are kept per path (?v= only forces a fresh copy); scripts per path + ?h= content hash
  const key = u.origin + u.pathname + (nav ? '' : u.search);
  e.respondWith(caches.open(C).then(async c => {
    const save = r => { if (r && (r.ok || r.type === 'opaque')) { c.put(key, r.clone()); const f = u.pathname.split('/').pop(); if (!nav) c.keys().then(ks => ks.forEach(k => { if (new URL(k.url).pathname.split('/').pop() === f && k.url !== key) c.delete(k); })); } return r; };
    const net = () => fetch(q, u.origin === CDN ? {} : { cache: 'no-store' }).then(save);
    if (nav && u.searchParams.has('v')) return net().catch(() => c.match(key));   // asked for a new version: network first
    const hit = await c.match(key);
    if (hit) { if (nav) e.waitUntil(net().catch(() => { })); return hit; }       // scripts are content-hashed: a hit is never stale
    return net();
  }));
});
