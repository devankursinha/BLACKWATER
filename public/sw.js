'use strict';
importScripts('/store.js');
const SHELL = 'ideabed-6', KEEP = ['/', '/store.js', '/map.js', '/feed.js', '/app.js', '/manifest.webmanifest', '/bed-192.png', '/bed-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => Promise.all(KEEP.map(u => fresh(c, u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== SHELL).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
/* Only our own pages are kept, never the host's "waking up" page. */
async function fresh(c, u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || r.headers.get('x-app') !== 'reels') throw new Error('not ours: ' + u); await c.put(u, r); }

async function later() { try { await self.registration.sync.register('up'); } catch (e) {} }
async function take(req) {
  let got = null;
  try { const f = await req.formData(), s = k => { const v = f.get(k); return typeof v === 'string' ? v : ''; }; got = await Reels.add(s('title'), s('text'), s('url')); } catch (e) {}
  await later();
  return Response.redirect(got ? '/saved?i=' + got.item.id + (got.again ? '&again=1' : '') : '/?empty=1', 303);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/healthz') return;
  if (e.request.method === 'POST' && u.pathname === '/share') { const p = take(e.request); e.respondWith(p); e.waitUntil(p.then(() => Reels.up()).catch(() => {})); return; }
  if (e.request.method !== 'GET') return;
  const name = e.request.mode === 'navigate' ? '/' : u.pathname;
  if (!KEEP.includes(name)) return;
  e.respondWith(caches.open(SHELL).then(async c => {
    const hit = await c.match(name);
    if (hit) { e.waitUntil(fresh(c, name).catch(() => {})); return hit; }
    return fetch(e.request);
  }));
});
self.addEventListener('sync', e => { if (e.tag === 'up') e.waitUntil(Reels.up()); });
