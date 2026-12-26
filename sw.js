// Keeps the Dara technician page openable without signal, so an entry can still be recorded.
const CACHE = 'dara-v1';
const PAGE = '/hydro-control/dara-contract.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGE])).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch(() => {})
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (x) { return; }

  // the page itself: network first, fall back to the saved copy
  if (req.mode === 'navigate' && u.pathname === PAGE) {
    e.respondWith(
      fetch(req).then(r => {
        const cp = r.clone();
        caches.open(CACHE).then(c => c.put(PAGE, cp)).catch(() => {});
        return r;
      }).catch(() =>
        caches.match(PAGE).then(r => r || new Response('<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;text-align:center;padding:40px">مفيش نت — افتح الصفحة لما يكون فيه نت</body>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
      )
    );
    return;
  }

  // the styling, so the page looks right without signal
  const host = u.hostname;
  if (host === 'cdn.tailwindcss.com' || host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(r => {
        const cp = r.clone();
        caches.open(CACHE).then(c => c.put(req, cp)).catch(() => {});
        return r;
      }))
    );
  }
});
