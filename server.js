// Black water: serves the game and lets everyone with the same link share one sea.
// Run: npm install && npm start      (uses PORT if the host sets it)
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const PAGE = fs.readFileSync(path.join(__dirname, 'index.html')), OPEN = fs.readFileSync(path.join(__dirname, 'open-sea.html')), PORT = process.env.PORT || 3000;
const MAX_IN_SEA = 4, MAX_BYTES = 4096, MAX_SIGNAL = 48000, MAX_PER_SEC = 45, MAX_SIGNALS = 80, MAX_SEAS = 200;
const seas = new Map(); let next = 1;
const server = http.createServer((q, r) => {
  const p = q.url.split('?')[0];
  if (p === '/healthz') { r.end('ok'); return; }
  if (p === '/ice') { // how two browsers find each other for the webcams; add a relay with TURN_URL, TURN_USER, TURN_PASS
    const ice = [{ urls: 'stun:stun.l.google.com:19302' }]; if (process.env.TURN_URL) ice.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USER || '', credential: process.env.TURN_PASS || '' });
    r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(ice)); return;
  }
  if (p === '/open-sea') { // the empty sea: just him and the waves
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); r.end(OPEN); return;
  }
  if (p !== '/' && p !== '/index.html') { r.writeHead(404).end('Not found'); return; }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); r.end(PAGE);
});
const wss = new WebSocketServer({ server, path: '/sea', maxPayload: MAX_SIGNAL });
const tell = (sea, from, msg) => { const s = JSON.stringify(msg); for (const c of sea) if (c !== from && c.readyState === 1 && c.bufferedAmount < 65536) c.send(s); };
wss.on('connection', (ws, q) => {
  const name = new URL(q.url, 'http://x').searchParams.get('n') || '';
  if (!/^[a-z0-9]{4,24}$/.test(name)) return ws.close(4000, 'bad name');
  let sea = seas.get(name);
  if (!sea) { if (seas.size >= MAX_SEAS) return ws.close(4002, 'busy'); seas.set(name, sea = new Set()); }
  if (sea.size >= MAX_IN_SEA) return ws.close(4001, 'full');
  ws.id = 'p' + String(next++).padStart(8, '0'); ws.live = true; ws.n = ws.m = 0; ws.t = Date.now();
  ws.send(JSON.stringify({ t: 'me', id: ws.id, here: [...sea].map(c => c.id) })); sea.add(ws); tell(sea, ws, { t: 'j', id: ws.id });
  for (const c of sea) if (c !== ws && c.last) ws.send(JSON.stringify({ t: 'p', id: c.id, p: c.last }));
  ws.on('pong', () => { ws.live = true; });
  ws.on('message', (d, bin) => {
    const now = Date.now(); if (now - ws.t > 1000) { ws.t = now; ws.n = ws.m = 0; } if (bin) return;
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 's') { // webcam handshake, passed to one person in the same sea; pictures and voices never come through here
      if (++ws.m > MAX_SIGNALS || typeof m.to !== 'string') return;
      for (const c of sea) if (c.id === m.to && c !== ws && c.readyState === 1) c.send(JSON.stringify({ t: 's', id: ws.id, d: m.d }));
      return;
    }
    if (m.t !== 'p' || ++ws.n > MAX_PER_SEC || d.length > MAX_BYTES || !m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
    ws.last = m.p; tell(sea, ws, { t: 'p', id: ws.id, p: m.p });
  });
  ws.on('error', () => {});
  ws.on('close', () => { sea.delete(ws); tell(sea, ws, { t: 'x', id: ws.id }); if (!sea.size) seas.delete(name); });
});
setInterval(() => { for (const c of wss.clients) { if (!c.live) { c.terminate(); continue; } c.live = false; c.ping(); } }, 25000);
server.listen(PORT, () => console.log('Black water is up on port ' + PORT));
