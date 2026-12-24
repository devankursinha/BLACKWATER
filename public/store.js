/* Used by the page and the background worker: the list on this phone, and keeping it in step with the other phone and Claude. */
(function (g) {
  'use strict'; let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('troubles', 1); r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; }));
  async function tx(st, mode, fn) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); }
  const all = () => tx('items', 'readonly', s => s.getAll()), one = id => tx('items', 'readonly', s => s.get(id)), get = k => tx('meta', 'readonly', s => s.get(k)), set = (k, v) => tx('meta', 'readwrite', s => s.put(v, k)), put = i => tx('items', 'readwrite', s => s.put(i));
  const nid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const blankC = () => ({ title: '', statement: '', idea: '', cat: '', age: '', st: '', err: '', w: 0, d: 0, report: null, u: 0 });
  async function add(raw) { raw = raw.trim(); if (!raw) return null; const t = Date.now(), i = { id: nid(), gone: 0, dirty: 1, h: { by: await get('me') || '', at: t, raw, title: '', statement: '', cat: '', again: 0, words: 0, u: t }, c: blankC(), more: [] }; await put(i); return i; }
  /* change what a person owns; never what Claude wrote */
  async function edit(id, ch) { const i = await one(id); if (!i) return; if (ch.gone) { i.gone = 1; i.more = []; i.c = blankC(); i.h.raw = '-'; } if (ch.h) Object.assign(i.h, ch.h); if (ch.more) i.more.push({ id: nid(), by: await get('me') || '', at: Date.now(), text: ch.more }); i.h.u = Math.max(Date.now(), i.h.u + 1); i.dirty = 1; await put(i); return i; }
  async function take(list) { let n = 0; for (const s of list || []) { const l = await one(s.id); if (l && l.dirty) { l.c = s.c.u >= l.c.u ? s.c : l.c; if (s.gone) { l.gone = 1; } if (s.h.u > l.h.u) l.h = s.h; for (const m of s.more) if (!l.more.some(o => o.id === m.id)) l.more.push(m); await put(l); } else if (!l || JSON.stringify([l.gone, l.h, l.c, l.more]) !== JSON.stringify([s.gone, s.h, s.c, s.more])) { await put({ id: s.id, gone: s.gone, h: s.h, c: s.c, more: s.more, dirty: 0 }); n++; } } return n; }
  async function call(items) {
    const h = { 'content-type': 'application/json', accept: 'application/json', 'x-key': await get('key') }, ck = await get('claude'); if (typeof ck === 'string') h['x-claude'] = ck;
    const r = await fetch('/api/sync', { method: 'POST', headers: h, body: JSON.stringify({ epoch: await get('epoch'), seq: await get('seq'), items: items.map(({ id, gone, h, c, more }) => ({ id, gone, h, c, more })) }) });
    if (r.status === 401) { await set('bad', 1); throw new Error('key'); }
    const j = await r.json(); if (!j || !j.ok || !j.epoch) throw new Error('not taken'); await set('bad', 0);
    if (j.claude) { await set('brain', j.claude); await set('brainAt', Date.now()); } else if (ck === '' || Date.now() - (await get('brainAt') || 0) > 8 * 864e5) await set('brain', '');   // the server forgets after a nap, Claude does not
    return j;
  }
  async function sync() {
    if (!await get('key')) return { changed: 0 };
    const mine = (await all()).filter(i => i.dirty).slice(0, 100); let j = await call(mine), n = 0;
    for (const s of mine) { const l = await one(s.id); if (l && l.h.u === s.h.u && l.more.length === s.more.length) { l.dirty = 0; await put(l); } }
    if (j.all) { const list = (await all()).filter(i => !i.dirty); await set('epoch', j.epoch); for (let k = 0; k < list.length; k += 40) j = await call(list.slice(k, k + 40)); await set('seq', 0); j = await call([]); }
    n = await take(j.items); await set('epoch', j.epoch); await set('seq', j.seq); return { changed: n };
  }
  const run = () => g.navigator && navigator.locks ? navigator.locks.request('troubles-sync', sync) : sync();
  g.Box = { all, one, get, set, put, add, edit, sync: run };
})(self);
