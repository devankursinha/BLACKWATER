'use strict';
const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const q = new URLSearchParams(location.search);
const standalone = matchMedia('(display-mode: standalone)').matches;
let ask = null;

const day = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
function weekStart(t) { const d = new Date(day(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
let later = false;
async function draw() {
  const key = await Reels.get('key'), bad = await Reels.get('bad'), book = await Reels.get('book'), shares = (await Reels.all()).filter(i => !i.gone);
  document.body.dataset.key = key ? 1 : '';
  if (!key || bad) { show('setup', true); show('notnow', false); $('s1').textContent = bad ? 'This link does not match' : 'This phone is not linked yet'; $('s2').textContent = 'Open the install link from your chat with Claude, on this phone, in Chrome. Anything you have kept stays here.'; show('install', false); }
  else if (!standalone && !later && matchMedia('(pointer:coarse)').matches) { show('setup', true); show('notnow', true); $('s1').textContent = 'One step left'; $('s2').textContent = ask ? 'Then Ideabed appears in your share menu.' : 'In Chrome, open the menu at the top right, tap Add to Home screen, then Install. After that Ideabed appears in your share menu.'; show('install', !!ask); }
  else show('setup', false);
  Bed.give({ book, shares, marks: (await Reels.get('marks')) || {}, unsent: shares.filter(i => !i.sent).length,
    mark: async (id, v) => { await Reels.mark(id, v); push(); },
    remove: async id => { const i = (await Reels.all()).find(x => x.id === id); if (!i) return; i.gone = 1; i.sent = 0; await Reels.put(i); await draw(); push(); } });
  if (key && !bad && !book) $('count').textContent = going ? 'Fetching your map\u2026' : navigator.onLine ? 'Your map could not be reached. Open me again in a minute.' : 'You are offline. Your map comes when you are back.';
}
let going = false;
async function push() {
  if (going) return; going = true;
  try { const r = await navigator.serviceWorker.ready; if (r.sync) await r.sync.register('up'); } catch (e) {}
  for (let k = 0; k < 6; k++) { try { await Reels.up(); break; } catch (e) { if (e.message === 'key') break; await new Promise(r => setTimeout(r, 4000 * (k + 1))); } }
  going = false; if (!$('home').hidden) await draw();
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
    if (h) { let g = {}; try { g = JSON.parse(decodeURIComponent(h[1])); } catch (e) {} history.replaceState(null, '', '/saved'); const r = await Reels.add(g.title, g.text, g.url); if (!r) { history.replaceState(null, '', '/'); show('home', true); await draw(); tell('There was no link in that one.'); return; } again = r.again; }
    const items = await Reels.all(), n = items.filter(i => !i.gone && i.at >= weekStart(Date.now())).length;
    $('word').textContent = again ? 'Already had it' : 'Saved';
    $('saidn').textContent = n === 1 ? 'First one this week' : n + ' this week';
    show('saved', true); $('saved').onclick = back;
    push(); setTimeout(back, 1300);
    return;
  }
  show('home', true); going = navigator.onLine; await draw(); going = false;
  if (q.get('empty')) { tell('There was no link in that one.'); history.replaceState(null, '', '/'); } else push();
})();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!$('home').hidden) draw(); });
addEventListener('appinstalled', () => { ask = null; show('install', false); $('s1').textContent = 'Done'; $('s2').textContent = 'Ideabed is on this phone. Go share something.'; });
addEventListener('hashchange', () => { if (/k=/.test(location.hash)) location.reload(); });
addEventListener('online', () => push());
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('home').hidden) push(); });
$('notnow').onclick = () => { later = true; show('setup', false); };
function tell(t) { setTimeout(() => { $('count').textContent = t; }, 60); }
$('install').onclick = async () => { if (!ask) return; const a = ask; a.prompt(); await a.userChoice; };
$('add').onsubmit = async e => { e.preventDefault(); const v = $('what').value.trim(); if (!v) return; const r = await Reels.add('', v, ''); $('what').value = ''; await draw(); if (r && r.again) tell('You already had that one.'); push(); };
