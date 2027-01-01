/* Shared by the page and the background worker: the list on the phone, and sending it on. */
(function (g) {
  'use strict';
  let dbp;
  function db() {
    return dbp || (dbp = new Promise((ok, no) => {
      const r = indexedDB.open('reels', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); };
    }));
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
  }
  const all = () => tx('items', 'readonly', s => s.getAll());
  const get = k => tx('meta', 'readonly', s => s.get(k));
  const set = (k, v) => tx('meta', 'readwrite', s => s.put(v, k));
  const put = i => tx('items', 'readwrite', s => s.put(i));

  const JUNK = /^(utm_.*|igsh|igshid|fbclid|gclid|mibextid|share_id|ref_src|ref_url)$/i;
  const HOST = [[/instagram\.com$/, /^(img_index|hl)$/, 1], [/youtu\.?be(\.com)?$/, /^(si|feature|pp)$/], [/spotify\.com$/, /^(si|context|pt)$/], [/(^|\.)(x|twitter)\.com$/, /^(s|t)$/], [/tiktok\.com$/, /^(_r|_t|is_.*|sender_.*)$/]];
  function tidy(u) {
    try {
      const x = new URL(u), h = HOST.find(h => h[0].test(x.hostname));
      for (const k of [...x.searchParams.keys()]) if (JUNK.test(k) || (h && (h[2] ? !h[1].test(k) : h[1].test(k)))) x.searchParams.delete(k);
      if (/(^|\.)instagram\.com$/.test(x.hostname)) x.hostname = 'www.instagram.com';
      return x.href;
    } catch (e) { return ''; }
  }
  /* Apps put the link in different places: look in all of them. */
  function read(title, text, url) {
    const whole = [url, text, title].filter(Boolean).join('\n');
    const m = whole.match(/https?:\/\/[^\s<>"']+/i);
    const link = m ? tidy(m[0].replace(/[).,;!?\]]+$/, '')) : '';
    let note = [title, text].filter(Boolean).join(' \u00b7 ').replace(/https?:\/\/[^\s<>"']+/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s\u00b7]+|[\s\u00b7]+$/g, '');
    return { url: link, note: note.slice(0, 2000) };
  }
  async function add(title, text, url) {
    const r = read(title, text, url);
    if (!r.url && !r.note) return null;
    if (r.url) {
      const old = (await all()).find(i => i.url === r.url);
      if (old) {
        const was = !old.gone;
        Object.assign(old, { at: Date.now(), n: was ? (old.n || 1) + 1 : 1, gone: 0, sent: 0, note: old.note || r.note });
        await put(old); return { item: old, again: was };
      }
    }
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    const item = { id, url: r.url, note: r.note, at: Date.now(), n: 1, gone: 0, sent: 0 };
    await put(item); return { item, again: false };
  }

  /* The free server sleeps when nobody asks. Knock until it is our own server that answers, not the host's "waking up" page. */
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function soon(ms) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }
  async function knock(ms, tell) {
    const end = Date.now() + ms; let asked = 0;
    for (;;) {
      try { const r = await fetch('/healthz?t=' + Date.now(), { cache: 'no-store', headers: { accept: 'text/html' }, signal: soon(12000) }); if (r.ok && r.headers.get('x-app') === 'reels') return true; } catch (e) {}
      if (Date.now() > end) return false;
      if (!asked++ && tell) tell();
      await nap(2500);
    }
  }
  async function post(key, items, marks) {
    const r = await fetch('/api/items', { signal: soon(20000), method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-key': key }, body: JSON.stringify({ items: items.map(({ id, url, note, at, n, gone }) => ({ id, url, note, at, n, gone })), marks }) });
    if (r.status === 401) { await set('bad', 1); throw new Error('key'); }
    const j = await r.json();              // the "waking up" page is not JSON, so it can never count as sent
    if (!j || !j.ok || !j.boot) throw new Error('not taken');
    return j;
  }
  /* What was planted, let grow or let go: the newest word wins, on whichever side it was said. */
  async function marked(m) { if (!m) return; const mine = (await get('marks')) || {}; let ch = false; for (const k in m) if (!mine[k] || m[k].at > mine[k].at) { mine[k] = m[k]; ch = true; } if (ch) await set('marks', mine); }
  async function mark(id, v) { const m = (await get('marks')) || {}; m[id] = v; await set('marks', m); }
  /* The sorted book lives on the phone too, so the map opens at once, even offline. */
  async function books(key, rev) {
    if (!Number.isFinite(rev)) return; const mine = await get('book'), have = mine ? mine.rev : 0; if (rev === have) return;
    const h = { accept: 'application/json', 'x-key': key };
    if (rev > have) { const r = await fetch('/api/book', { headers: h }); if (r.ok) { const b = await r.json(); if (b && b.rev && Array.isArray(b.ideas)) await set('book', b); } }
    else await fetch('/api/book', { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(mine) });
  }
  async function send() {
    const key = await get('key'); if (!key) return 'nokey';
    const seen = await get('boot'), list = await all();
    const first = list.filter(i => !i.sent).slice(0, 500);
    if (!first.length && !g.window) return 'none';
    if (!await knock(g.window ? 90000 : 45000, g.onwait)) throw new Error('asleep');
    const j = await post(key, first, (await get('marks')) || {});
    await set('bad', 0); if (j.list) await set('list', j.list);
    for (const i of first) { const now = (await tx('items', 'readonly', s => s.get(i.id))); if (now && now.at === i.at && now.gone === i.gone) { now.sent = 1; await put(now); } }
    if (j.boot !== seen) {                 // the server has slept since: give it the whole list again
      const rest = list.filter(i => i.sent).sort((a, b) => a.at - b.at).slice(-500);
      if (rest.length) await post(key, rest);
      await set('boot', j.boot);
    }
    await marked(j.marks); await books(key, j.bookRev);
    return 'ok';
  }
  const up = () => (g.navigator && navigator.locks ? navigator.locks.request('reels-up', send) : send());
  g.Reels = { all, get, set, put, add, read, up, mark };
})(self);
