'use strict';
const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const q = new URLSearchParams(location.search);
const standalone = matchMedia('(display-mode: standalone)').matches;
let ask = null;

const NAMES = [[/instagram\.com\/(reel|reels|p|tv)\//, 'Instagram reel'], [/instagram\.com/, 'Instagram'], [/youtu\.?be/, 'YouTube'], [/tiktok\.com/, 'TikTok'], [/(twitter|x)\.com/, 'X'], [/spotify\.com/, 'Spotify'], [/reddit\.com|redd\.it/, 'Reddit'], [/pinterest|pin\.it/, 'Pinterest']];
function name(i) {
  if (!i.url) return i.note;
  const n = NAMES.find(n => n[0].test(i.url)); if (n) return n[1];
  try { return new URL(i.url).hostname.replace(/^www\./, ''); } catch (e) { return i.url; }
}
const day = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
function weekStart(t) { const d = new Date(day(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
const when = t => new Date(t).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

async function draw() {
  const key = await Reels.get('key'), bad = await Reels.get('bad'), items = (await Reels.all()).filter(i => !i.gone).sort((a, b) => b.at - a.at);
  const wk = weekStart(Date.now()), n = items.filter(i => i.at >= wk).length, wait = items.filter(i => !i.sent).length;
  $('lede').textContent = !key ? '' : items.length ? (n === 1 ? '1 kept this week.' : n + ' kept this week.') : 'Nothing here yet. Share something and pick Ideabed.';
  show('add', !!key);
  const doc = await Reels.get('list'); if (doc && /^https:\/\/claude\.ai\//.test(doc)) { $('doc').href = doc; show('doc', true); }
  if (!key || bad) { show('setup', true); $('s1').textContent = bad ? 'This link does not match' : 'This phone is not linked yet'; $('s2').textContent = 'Open the install link from your chat with Claude, on this phone, in Chrome. Anything you have kept stays here.'; show('install', false); }
  else if (!standalone) { show('setup', true); $('s1').textContent = 'One step left'; $('s2').textContent = ask ? 'Then Ideabed appears in your share menu.' : 'In Chrome, open the menu at the top right, tap Add to Home screen, then Install. After that Ideabed appears in your share menu.'; show('install', !!ask); }
  else show('setup', false);
  const box = $('list'); box.textContent = ''; let head = null, ul = null;
  for (const i of items.slice(0, 300)) {
    const w = weekStart(i.at), h = w === wk ? 'This week' : w === weekStart(wk - 1) ? 'Last week' : 'Week of ' + new Date(w).toLocaleDateString([], { day: 'numeric', month: 'long' });
    if (h !== head) { head = h; const e = document.createElement('h2'); e.textContent = h; ul = document.createElement('ul'); box.append(e, ul); }
    const li = document.createElement('li'), a = document.createElement(i.url ? 'a' : 'span'), s = document.createElement('small'), x = document.createElement('button');
    a.className = 't'; if (i.url) { a.href = i.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    a.textContent = name(i); s.textContent = [i.url && i.note ? i.note.slice(0, 90) : '', when(i.at), i.n > 1 ? 'shared ' + i.n + ' times' : ''].filter(Boolean).join(' \u00b7 '); a.append(s);
    x.textContent = '\u00d7'; x.setAttribute('aria-label', 'Remove ' + name(i)); x.onclick = async () => { i.gone = 1; i.sent = 0; await Reels.put(i); await draw(); push(); };
    li.append(a, x); ul.append(li);
  }
  $('state').textContent = !key || !items.length ? '' : wait ? wait + ' still on this phone only. ' + (navigator.onLine ? 'Sending\u2026' : 'They go when you are back online.') : 'All sent.';
}
let going = false;
async function push() {
  if (going) return; going = true;
  try { const r = await navigator.serviceWorker.ready; if (r.sync) await r.sync.register('up'); } catch (e) {}
  for (let k = 0; k < 6; k++) { try { await Reels.up(); break; } catch (e) { if (e.message === 'key') break; await new Promise(r => setTimeout(r, 4000 * (k + 1))); } }
  going = false; if (!$('home').hidden) draw();
}

function back() {
  window.close();                                   // straight back to where you were
  setTimeout(() => { history.replaceState(null, '', '/'); show('saved', false); show('home', true); draw(); }, 350);
}
(async () => {
  const m = location.hash.match(/k=([\w-]{16,80})/);
  if (m) { await Reels.set('key', m[1]); await Reels.set('bad', 0); await Reels.set('boot', ''); history.replaceState(null, '', '/'); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (location.pathname === '/saved') {
    const h = location.hash.match(/^#s=(.*)$/); let again = q.get('again');
    if (h) { let g = {}; try { g = JSON.parse(decodeURIComponent(h[1])); } catch (e) {} history.replaceState(null, '', '/saved'); const r = await Reels.add(g.title, g.text, g.url); if (!r) { history.replaceState(null, '', '/'); show('home', true); await draw(); $('state').textContent = 'There was no link in that one.'; return; } again = r.again; }
    const items = await Reels.all(), n = items.filter(i => !i.gone && i.at >= weekStart(Date.now())).length;
    $('word').textContent = again ? 'Already had it' : 'Saved';
    $('count').textContent = n === 1 ? 'First one this week' : n + ' this week';
    show('saved', true); $('saved').onclick = back;
    push(); setTimeout(back, 1300);
    return;
  }
  show('home', true); await draw();
  if (q.get('empty')) { $('state').textContent = 'There was no link in that one.'; history.replaceState(null, '', '/'); } else push();
})();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!$('home').hidden) draw(); });
addEventListener('appinstalled', () => { ask = null; show('install', false); $('s1').textContent = 'Done'; $('s2').textContent = 'Ideabed is on this phone. Go share something.'; });
addEventListener('hashchange', () => { if (/k=/.test(location.hash)) location.reload(); });
addEventListener('online', () => push());
$('install').onclick = async () => { if (!ask) return; const a = ask; a.prompt(); await a.userChoice; };
$('add').onsubmit = async e => { e.preventDefault(); const v = $('what').value.trim(); if (!v) return; const r = await Reels.add('', v, ''); $('what').value = ''; await draw(); if (r && r.again) $('state').textContent = 'You already had that one.'; push(); };
