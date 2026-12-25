'use strict';
importScripts('/store.js');
const SHELL = '{{theme}}-7', KEEP = ['/', '/look.css', '/store.js', '/app.js', '/manifest.json', '/{{theme}}-192.png', '/{{theme}}-512.png', '/head-l.woff2', '/serif-l.woff2', '/body-l400.woff2', '/body-l600.woff2', '/head-d.woff2', '/body-d400.woff2', '/body-d600.woff2', ...{{own}}];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => Promise.all(KEEP.map(u => fresh(c, u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== SHELL).map(n => caches.delete(n)))).then(() => self.clients.claim())));
async function fresh(c, u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || (!'{{api}}' && r.headers.get('x-app') !== '{{theme}}')) throw new Error('not ours: ' + u); await c.put(u, r); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin || e.request.method !== 'GET' || /^\/(api|mcp|healthz)/.test(u.pathname)) return;
  const name = e.request.mode === 'navigate' ? '/' : u.pathname; if (!KEEP.includes(name)) return;
  e.respondWith(caches.open(SHELL).then(async c => { const hit = await c.match(name); if (hit) { if (!/woff2$/.test(name)) e.waitUntil(fresh(c, name).catch(() => {})); return hit; } return fetch(e.request); }));
});
self.addEventListener('sync', e => { if (e.tag === 'up') e.waitUntil(Box.sync()); });
