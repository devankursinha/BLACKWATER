'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 10000;
const KEY = Buffer.from((process.env.KEY_SHA256 || '').trim().toLowerCase(), 'hex');
const LIST = process.env.LIST_URL || '';
const BOOT = crypto.randomBytes(6).toString('hex');
const PUB = path.join(__dirname, 'public');
const box = new Map();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const files = {};
for (const f of fs.readdirSync(PUB)) files['/' + f] = { body: fs.readFileSync(path.join(PUB, f)), type: TYPES[path.extname(f)] || 'application/octet-stream' };
files['/'] = files['/index.html'];
files['/saved'] = files['/index.html'];

const HEAD = {
  'x-app': 'reels', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const send = (res, code, body, type, more) => { res.writeHead(code, { ...HEAD, 'content-type': type || 'application/json', 'cache-control': 'no-cache', ...more }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };

function allowed(req) {
  const k = String(req.headers['x-key'] || '');
  if (KEY.length !== 32 || !k) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(k).digest(), KEY);
}
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');
function clean(i) {
  if (!i || typeof i !== 'object') return null;
  const id = str(i.id, 40), url = str(i.url, 1200), note = str(i.note, 2000);
  if (!/^[\w-]{4,40}$/.test(id) || (!url && !note)) return null;
  if (url && !/^https?:\/\//i.test(url)) return null;
  return { id, url, note, at: Number.isFinite(i.at) ? Math.round(i.at) : Date.now(), n: Math.min(99, Math.max(1, i.n | 0)), gone: i.gone ? 1 : 0 };
}
function log(list) { for (let k = 0; k < list.length; k += 12) console.log('REELS ' + JSON.stringify(list.slice(k, k + 12))); }

http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (p === '/healthz') return send(res, 200, 'ok', 'text/plain');
  if (p === '/api/items') {
    if (!allowed(req)) return setTimeout(() => send(res, 401, { ok: false }), 400);
    if (req.method === 'GET') return send(res, 200, { ok: true, boot: BOOT, list: LIST, items: [...box.values()] });
    if (req.method !== 'POST') return send(res, 405, { ok: false });
    let size = 0; const parts = [];
    req.on('data', d => { size += d.length; if (size > 600000) { send(res, 413, { ok: false }); req.destroy(); } else parts.push(d); });
    req.on('end', () => {
      let b; try { b = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch (e) { return send(res, 400, { ok: false }); }
      const got = (Array.isArray(b.items) ? b.items : []).slice(0, 600).map(clean).filter(Boolean);
      const fresh = got.filter(i => JSON.stringify(box.get(i.id)) !== JSON.stringify(i));
      for (const i of fresh) { box.delete(i.id); box.set(i.id, i); }
      while (box.size > 3000) box.delete(box.keys().next().value);
      if (fresh.length) log(fresh);
      send(res, 200, { ok: true, boot: BOOT, list: LIST, got: got.length, have: box.size });
    });
    return;
  }
  // Only reached if the phone's own copy of the app has not taken over yet: hand the share back to the page, which keeps it.
  if (p === '/share') {
    const parts = []; let size = 0;
    req.on('data', d => { size += d.length; if (size < 60000) parts.push(d); });
    req.on('end', () => {
      const raw = Buffer.concat(parts).toString('utf8'), got = {};
      for (const k of ['title', 'text', 'url']) { const m = raw.match(new RegExp('name="' + k + '"[^]*?\\r\\n\\r\\n([^]*?)\\r\\n--')); if (m) got[k] = m[1].slice(0, 2000); }
      send(res, 303, '', 'text/plain', { location: '/saved#s=' + encodeURIComponent(JSON.stringify(got)) });
    });
    return;
  }
  if (p === '/sw.js') console.log('phone app fetched its offline copy');
  const f = files[p];
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) return send(res, 404, 'Not here', 'text/plain');
  send(res, 200, req.method === 'HEAD' ? '' : f.body, f.type);
}).listen(PORT, () => console.log('reels up, boot ' + BOOT + (KEY.length === 32 ? '' : ', NO KEY SET')));
