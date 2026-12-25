'use strict';
const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, android = /Android/i.test(navigator.userAgent), ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let ask = null, only = '', open = '', settings = false, state = '', brain = '', going = false, again = false, from = null, drawn = '';

/* every word on screen goes in as text, never as markup */
function el(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) { if (v === undefined || v === null || v === false) continue; if (k === 'on') e.onclick = v; else if (k === 'cls') e.className = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  for (const k of kids.flat()) if (k || k === 0) e.append(k); return e;
}
const G = {
  'Sleep': 'M19 14.5A7.5 7.5 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500z', 'Feeding': 'M9 4h6v3H9zM8 7h8l1 4v8a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 19v-8zM7 14h5', 'Bath and potty': 'M12 4c3.500 4.200 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.800 5.500-10z', 'Clothes': 'M9 4 4 7.500l2 3.500 2-1v10h8V10l2 1 2-3.500L15 4c-.5 1.500-1.500 2.200-3 2.200S9.500 5.500 9 4z',
  'Health': 'M12 5v14M5 12h14', 'Safety': 'M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6z', 'Play': 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM5 9c4 0 9 3 10 10.500M19 9.500c-4 0-7 1.500-9.500 10', 'Learning': 'M12 7c-2-1.600-4.700-2-8-2v13c3.300 0 6 .4 8 2 2-1.600 4.700-2 8-2V5c-3.300 0-6 .4-8 2zM12 7v13',
  'Feelings': 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 10v.5M15 10v.5M8.500 14.500c2 2 5 2 7 0', 'Travel': 'M4 5h2.500l1.500 9h10M7.300 10H18l1-4M9.500 19a1 1 0 1 0 0-.1M16.500 19a1 1 0 1 0 0-.1', 'School': 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3', 'Tidying up': 'M4 9h16v11H4zM4 9l2-4h12l2 4M10 13h4', 'For parents': 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3.500v2M12.500 3.500v2',
  'Home': 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6', 'Phone and apps': 'M7.500 3.500h9v17h-9zM11 17.500h2', 'Work': 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', 'Making things': 'M13 7l4 4M4 20l9.500-9.500M12 5l3-2 6 6-2 3z', 'Money': 'M7 5h10M7 9h10M8 5c6 0 6 8 0 8l7 7', 'Getting around': 'M6 19c0-6 12-6 12-12M18 7a2 2 0 1 0 0-.1M6 19a1.500 1.500 0 1 0 0-.1', 'City': 'M4 20V9h6v11M10 20V4h6v16M16 20v-8h4v8M3 20h18', 'Body': 'M12 6.500a2 2 0 1 0 0-.1M5 11h14M12 11v5M12 15l-3 6M12 15l3 6', 'People': 'M9 9a2.500 2.500 0 1 0 0-.1M4 19c0-7 10-7 10 0M16.500 10a2 2 0 1 0 0-.1M16 14c3 0 4.500 2 4.500 5',
  '': 'M7 12h.01M12 12h.01M17 12h.01' };
function glyph(c) {
  const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), b = document.createElementNS(N, 'path'), p = document.createElementNS(N, 'path');
  s.setAttribute('viewBox', '0 0 44 44'); s.setAttribute('class', APP.soft ? 'glyph ' + (APP.tints[APP.cats.indexOf(c)] || 'plain') : 'glyph'); s.setAttribute('aria-hidden', 'true');
  b.setAttribute('d', 'M22 1c13 0 21 8 21 21s-9 21-21 21S1 35 1 21 9 1 22 1z'); b.setAttribute('fill', 'var(--fill)');
  p.setAttribute('d', G[c] || G['']); p.setAttribute('transform', 'translate(10 10)'); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', G[c] ? '1.7' : '3'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.append(b, p); return s;
}
const when = t => { const d = new Date(t), n = new Date(), days = Math.round((new Date(n).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5); return days === 0 ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : days === 1 ? 'Yesterday' : d.toLocaleDateString([], { day: 'numeric', month: 'short', ...(d.getFullYear() !== n.getFullYear() ? { year: 'numeric' } : {}) }); };
const title = i => i.h.title || i.c.title || (i.h.raw.length > 90 ? i.h.raw.slice(0, 88).trim() + '\u2026' : i.h.raw), catOf = i => i.h.cat || i.c.cat, isIdea = i => APP.ideas && (i.h.kind || i.c.kind) === 'idea', inView = i => !only || (only === '*' ? isIdea(i) : catOf(i) === only);
const stage = i => !i.c.title || i.c.w < i.h.words ? 'write' : !i.c.report || i.c.d < i.h.again ? 'research' : '';
const ex = i => i.h.by === 'Example', who = i => ex(i) ? 'Example' : [APP.people && i.h.by, when(i.h.at)].filter(Boolean).join(', ');
function status(i, seen) {
  if (i.c.st === 'writing') return ['Claude is writing it up', 'pulse']; if (i.c.st === 'looking') return ['Claude is researching it', 'pulse']; if (i.c.st === 'stuck') return ['Needs a look', 'stuck'];
  const s = stage(i); if (s === 'write') return [brain ? 'Waiting for Claude' : 'Noted', '']; if (s === 'research') return [i.c.report ? 'Report ready, a new one is coming' : brain ? 'Written up, research is next' : 'Written up', ''];
  return seen && seen[i.id] === i.c.d ? [i.c.report.verdict.call, ''] : [ex(i) ? 'See a finished report' : 'New report', 'ready'];
}

/* ---------- the list ---------- */
const live = async () => (await Box.all()).filter(i => !i.gone).sort((a, b) => ex(a) - ex(b) || b.h.at - a.h.at);
async function draw() {
  const [key, bad, me, items, seen, tip] = await Promise.all([Box.get('key'), Box.get('bad'), Box.get('me'), live(), Box.get('seen'), Box.get('tip')]); brain = await Box.get('brain') || '';
  $('rec').disabled = !key; const sum = JSON.stringify([!key, bad, me, tip, !!ask, brain, only, seen, new Date().toDateString(), items.map(i => [i.id, i.h, i.c.title, i.c.cat, i.c.kind, i.c.st, i.c.w, i.c.d])]), same = sum === drawn; drawn = sum;
  if (!same) rows(key, bad, me, items, seen, tip); const wait = (await Box.all()).filter(i => i.dirty).length; $('state').textContent = !key || !wait ? '' : state === 'going' ? 'Sending\u2026' : wait + (wait === 1 ? ' note is' : ' notes are') + ' on this phone only. ' + (navigator.onLine ? 'Trying again shortly.' : 'It goes when you are back online.');
  if (open) page(open, true);
}
function rows(key, bad, me, items, seen, tip) {
  note(key, bad, me, items, tip);
  const n = {}; for (const i of items) { const c = catOf(i); if (c) n[c] = (n[c] || 0) + 1; }
  n['*'] = items.filter(isIdea).length; const have = [...(n['*'] && n['*'] < items.length ? ['*'] : []), ...APP.cats.filter(c => n[c])]; if (only && !n[only]) only = '';
  const left = $('cats').scrollLeft; show('cats', have.length > 1);
  $('cats').replaceChildren(...['', ...have].map(c => el('button', { 'aria-pressed': String(only === c), on: () => { only = c; draw(); } }, c ? (c === '*' ? 'Ideas' : c) + ' ' + n[c] : 'All'))); $('cats').scrollLeft = left;
  $('list').replaceChildren(...items.filter(inView).map(i => {
    const [s, k] = status(i, seen), b = el('button', { on: () => go(i.id), 'data-id': i.id }, glyph(catOf(i)), el('span', {}, el('b', {}, title(i)), APP.soft ? el('small', {}, isIdea(i) ? el('i', {}, 'Idea') : '', el('em', { cls: k }, s), el('span', {}, who(i))) : el('small', {}, isIdea(i) ? 'Idea \u00b7 ' : '', el('em', { cls: k }, s), ' \u00b7 ' + who(i)))); return el('li', {}, b); }));
  const mine = items.filter(i => !ex(i)); $('empty').textContent = key && !mine.length ? 'Nothing of yours yet. ' + APP.empty : ''; show('empty', !!$('empty').textContent);
}
function note(key, bad, me, items, tip) {
  const t = $('note'), put = (b, p, go, fn, extra) => { t.replaceChildren(el('b', {}, b), el('p', {}, p), ...(extra || []), ...(go ? [el('button', { cls: 'yes', on: fn }, go)] : [])); t.hidden = false; };
  if (t.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  if (!key || bad) { const f = el('input', { id: 'paste', placeholder: 'https://\u2026', inputMode: 'url', autocomplete: 'off', 'aria-label': 'The link you were sent' }); return put(bad ? 'This link no longer matches' : 'This phone is not linked yet', 'Open the link you were sent, or paste it here.' + (bad ? ' Your notes are safe on this phone.' : ''), 'Link this phone', async () => { const m = f.value.match(/#(.*k=[\w-]{16,80}.*)$/); if (!m) { f.focus(); return; } f.blur(); await linked('#' + m[1]); await draw(); push(); }, [f]); }
  const nameless = APP.people && !me, early = APP.soft && !ios;                          // an iPhone's home screen copy keeps its own notes, so there it still comes first
  if (!standalone && tip !== 'browser' && !(early && (nameless || !items.some(i => !ex(i))))) return put('Put it on your home screen', ask ? 'Then it opens like any other app.' : ios ? 'In Safari, tap Share, then Add to Home Screen. Open it from there next time.' : 'In Chrome, open the menu at the top right and tap Add to Home screen, then Install.', ask ? 'Install' : 'I\u2019ll use it here', async () => { if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice; } else await Box.set('tip', 'browser'); draw(); });
  if (nameless) { const f = el('input', { id: 'who', placeholder: 'Your first name', autocomplete: 'given-name', maxLength: 40, 'aria-label': 'Your first name' }); return put(APP.soft ? 'What\u2019s your name?' : 'Who is this?', 'So you can both see who noticed what.', 'That\u2019s me', async () => { const v = f.value.trim(); if (v) { await Box.set('me', v); f.blur(); draw(); } else f.focus(); }, [f]); }
  if (!brain && items.some(i => !ex(i))) return put('Claude is not connected yet', 'Your notes are safe. Connect Claude and it writes them up and researches them.', 'Connect Claude', () => go('settings'));
  t.hidden = true;
}

/* ---------- sending and receiving ---------- */
async function push() {
  if (going) { again = true; return; } going = true; state = 'going';
  try { const r = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(); if (r && r.sync) await r.sync.register('up'); } catch {}
  for (let k = 0; k < 7; k++) { try { await Box.sync(); state = ''; break; } catch (e) { state = 'late'; if (e.message === 'key') break; await draw(); await new Promise(r => setTimeout(r, Math.min(20000, 3000 * (k + 1)))); } }
  going = false; await draw(); if (again) { again = false; push(); }
}
let last = 0; setInterval(async () => { if (document.hidden || going || talking) return; const busy = (await live()).some(i => ['writing', 'looking'].includes(i.c.st) || (brain === 'key' && stage(i))); if (Date.now() - last > (busy ? 7000 : 45000)) { last = Date.now(); push(); } }, 3500);

/* ---------- talking ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let talking = false, rec = null, base = '', heard = '', quiet = 0, fails = 0, lang = 'en-IN';
const mood = m => { if (APP.soft) document.body.dataset.mood = m; }, still = matchMedia('(prefers-reduced-motion:reduce)');
function nudge(e, frames, ms) { if (APP.soft && e && e.animate && !still.matches) e.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.500,.5,1)' }); }

/* you are heard: a bloop, a red dot, and fur that stands up. A phone lends its microphone to one listener at a time, and an iPhone can go deaf if a sound
   plays while it listens. So the bloop ends before the microphone opens, and the fur follows the words as they are heard, never a second microphone. */
let opening = 0, dot = null, coat = null, puffed = 0, aim = 0, turn = 0, ticking = 0, then = 0;
async function bloop() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c;
  try {
    c = new C(); if (c.state !== 'running') await c.resume(); const t = c.currentTime + .01;
    for (const [at, from, to, long, loud] of [[0, 340, 430, .06, .12], [.05, 400, 940, .16, .30]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(from, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + long * .7);
      g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(loud, t + at + .014); g.gain.exponentialRampToValueAtTime(loud * .65, t + at + long * .55); g.gain.exponentialRampToValueAtTime(.0001, t + at + long); o.connect(g).connect(c.destination); o.start(t + at); o.stop(t + at + long + .02);
      if (at) await new Promise(r => { o.onended = r; });
    }
  } catch {} try { await c.close(); } catch {}
}
if (APP.soft) {
  const cv = el('canvas', { 'aria-hidden': 'true' }); $('rec').prepend(cv); dot = el('b', { id: 'dot', 'aria-hidden': 'true' }); $('rec').after(dot);
  const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), awake = ['#fff0cd', '#ffdcc0', '#ffc3b6', '#fab3c9', '#dfb4e4'].map(rgb), asleep = ['#fff5d8', '#ffe9cc', '#ffdbce', '#f8cedb', '#e0ccee'].map(rgb), N = 28;
  const tint = (st, a) => { const u = Math.min(3.999, Math.max(0, (.5 + .5 * (.46 * Math.cos(a) + .62 * Math.sin(a)) / .772) * 4)), k = u | 0; return 'rgb(' + st[k].map((v, j) => Math.round(v + (st[k + 1][j] - v) * (u - k))).join(' ') + ')'; };
  const hairs = Array.from({ length: N }, (_, b) => Array.from({ length: 120 }, () => ({ a: (b + Math.random()) / N * 6.2832, l: Math.random() ** 1.6, w: Math.random() + Math.random() - 1, r: 1.02 + .08 * Math.random() })));
  coat = { cv, g: cv.getContext('2d'), hairs, day: hairs.map((_, b) => tint(awake, (b + .5) / N * 6.2832)), night: hairs.map((_, b) => tint(asleep, (b + .5) / N * 6.2832)), bumps: [0, 0, 0, 0] };
}
function puff(n) { if (!APP.soft) return; aim = Math.min(1, aim + n); coat.bumps = coat.bumps.map((v, k) => (v + 1.2 + Math.random() * 1.8 * (k % 2 ? -1 : 1))); if (!ticking) { then = performance.now(); ticking = requestAnimationFrame(tick); } }
function felt(n) { if (APP.soft) for (let k = 0; k < Math.min(n, 5); k++) setTimeout(puff, k * 130, .42); }              // words land in clumps, so each one gets its own beat
function tick(now) {
  const dt = Math.min(.05, (now - then) / 1000), up = aim > puffed; then = now; puffed += (aim - puffed) * (1 - Math.exp(-dt / (up ? .13 : .5))); aim *= Math.exp(-dt / .45); turn += dt * (.8 + 1.4 * puffed);
  const over = puffed < .006 && aim < .006; if (over) puffed = aim = 0; dot.style.setProperty('--e', puffed.toFixed(3));
  const { cv, g, hairs, bumps } = coat, wide = cv.clientWidth * Math.min(1.5, devicePixelRatio || 1); if (cv.width !== Math.round(wide)) cv.width = cv.height = Math.round(wide);
  g.clearRect(0, 0, cv.width, cv.height); if (over) { ticking = 0; return; } ticking = requestAnimationFrame(tick); if (still.matches) return;
  const m = cv.width / 2, R = cv.width * .2576, px = R / 100, lift = puffed ** .7, shade = document.body.dataset.mood === 'type' ? coat.night : coat.day; g.lineCap = 'round';
  const wave = a => .86 + .08 * Math.sin(3 * a + bumps[0] * .3 + turn) + .06 * Math.sin(5 * a - bumps[1] * .3 - turn * 1.4);          // almost even all round: down, not a sound meter
  hairs.forEach((lot, b) => {
    g.strokeStyle = shade[b];
    for (const [part, width, see] of [[1, .55, .62], [.6, .85, .5]]) {
      g.beginPath(); g.lineWidth = width * px; g.globalAlpha = see * Math.min(1, puffed * 2.5);
      for (const h of lot) {
        const long = R * (.02 + lift * .175 * wave(h.a) * (.45 + .75 * h.l)) * part, lean = .42 * Math.sin(h.a * 3 + 1 + turn * .5) + h.w * .34 + .07 * Math.sin(turn * 1.6 + h.a * 6), r = R * h.r, X = m + Math.cos(h.a) * r, Y = m + Math.sin(h.a) * r, e = h.a + lean, E = h.a - lean * .5;
        g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(E) * long * .55, Y + Math.sin(E) * long * .55, X + Math.cos(e) * long, Y + Math.sin(e) * long);
      }
      g.stroke();
    }
  });
}
const say = s => { $('hear').textContent = s; }, low = s => s.toLowerCase();
function gather(results) {                                                                // some Android phones repeat the whole sentence with each new word
  const done = []; let tail = '';
  for (const r of results) {
    const t = r[0].transcript.trim(); if (!t) continue;
    if (r.isFinal && !(android && r[0].confidence === 0)) { const p = done[done.length - 1]; if (p && low(t).startsWith(low(p))) done[done.length - 1] = t; else if (!(android && p && low(p).startsWith(low(t)))) done.push(t); tail = ''; } else tail = android ? t : (tail + ' ' + t).trim();
  }
  if (tail && done.length && low(tail).startsWith(low(done[done.length - 1]))) done.pop(); return [...done, tail].filter(Boolean).join(' ');
}
const words = () => (base + ' ' + heard).replace(/\s+/g, ' ').trim();
function listen() {
  rec = new SR(); const me = rec; let began = Date.now(), got = false; rec.lang = lang; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => { if (me !== rec) return; got = true; fails = 0; quiet = Date.now(); const was = words(); heard = gather([...e.results]); say(words()); if (words() !== was) felt(Math.max(1, words().split(' ').length - was.split(' ').length)); Box.set('draft', words()).catch(() => {}); };
  rec.onerror = e => { if (me === rec && ['not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture'].includes(e.error)) finish(e.error); };
  rec.onend = () => { if (me !== rec) return; if (!talking) return finish(); base = words(); heard = ''; if (!got && Date.now() - began < 1500 && ++fails > 3) return finish('silent'); setTimeout(() => { if (talking && me === rec) try { listen(); } catch { finish('silent'); } }, 120); };
  let up = false; rec.onstart = rec.onaudiostart = () => { up = true; if (me === rec && dot) dot.className = 'on'; }; rec.onsoundstart = rec.onspeechstart = () => { if (me === rec) puff(.35); }; if (ios && standalone) setTimeout(() => { if (me === rec && talking && !up && !got) finish('service-not-allowed'); }, 2500);
  rec.start();
}
function start() {
  if (talking) return stop(); if (!SR) return typing('Tap the mic on your keyboard and talk, or type.');
  talking = true; base = heard = ''; fails = 0; quiet = Date.now(); $('rec').setAttribute('aria-pressed', 'true'); $('rec').setAttribute('aria-label', 'Stop and keep it'); say(APP.soft ? 'I\u2019m listening' : 'Listening. Tap again when you are done.'); show('typed', false); mood('up'); if (APP.soft) scrollTo(0, 0);
  const go = () => { opening = 0; try { listen(); } catch { finish('silent'); } }; if (!APP.soft) return go();
  const mine = opening = Date.now(); Promise.race([bloop(), new Promise(r => setTimeout(r, 500))]).then(() => { if (opening === mine && talking) go(); });
}
function stop() { if (!talking) return; if (opening) { opening = 0; return finish(); } talking = false; const r = rec; try { r.stop(); } catch {} setTimeout(() => { if (rec === r) finish(); }, 1600); }
async function finish(why) {
  const r = rec; if (!r && !talking) return; rec = null; talking = false; opening = 0; if (dot) dot.className = ''; try { r.abort(); } catch {} $('rec').setAttribute('aria-pressed', 'false'); $('rec').setAttribute('aria-label', 'Record a note'); const w = words(); base = heard = ''; mood(w ? 'glad' : '');
  if (w) { await keep(w); return; } await Box.set('draft', '');
  if (why === 'not-allowed' && !ios) return say('The microphone is off for this app. Allow it in your phone\u2019s settings, or type it.');
  if (why && why !== 'silent') return typing('Tap the mic on your keyboard and talk, or type.'); say('I didn\u2019t catch any words. Try again, or type it.');
}
async function keep(w) { const i = await Box.add(w); await Box.set('draft', ''); say('Kept. ' + (brain ? 'Claude takes it from here.' : 'It\u2019s in your list.')); only = ''; await draw(); push(); if (APP.soft) landed(); return i; }
let nap = 0;
function landed() {                                                                       // the note drops out of the ball and into the list
  const said = $('hear').textContent; mood('glad'); nudge($('rec').querySelector('i'), [{ scale: '1' }, { scale: '1.10 .88' }, { scale: '.97 1.04' }, { scale: '1' }], 620);
  nudge($('list').firstElementChild, [{ opacity: 0, transform: 'translateY(-26px) scale(.94)' }, { opacity: 1, transform: 'none' }], 520);
  clearTimeout(nap); nap = setTimeout(() => { if (talking) return; mood(''); if ($('hear').textContent === said) say(APP.ask); }, 4500);
}
function typing(s) { mood('type'); show('typed', true); $('words').focus(); if (s || APP.soft) say(s || ''); }
setInterval(() => { if (talking && Date.now() - quiet > 25000) stop(); }, 1000);
$('rec').onclick = start; $('type').onclick = () => { if (talking) stop(); typing(); }; $('words').oninput = () => felt(1); $('no').onclick = () => { mood(''); show('typed', false); $('words').value = ''; say(APP.ask); };
$('typed').onsubmit = async e => { e.preventDefault(); const v = $('words').value.trim(); if (!v) return $('words').focus(); $('words').value = ''; show('typed', false); await keep(v); };
const setLang = l => { lang = l; $('lang').textContent = (APP.soft ? '' : 'Speaking ') + (l === 'hi-IN' ? '\u0939\u093f\u0902\u0926\u0940' : 'English'); $('lang').setAttribute('aria-label', l === 'hi-IN' ? 'Speaking Hindi. Tap for English' : 'Speaking English. Tap for Hindi'); };
$('lang').onclick = async () => { setLang(lang === 'hi-IN' ? 'en-IN' : 'hi-IN'); await Box.set('lang', lang); if (talking && !opening) { const w = words(); rec = null; base = w; heard = ''; listen(); } };

/* ---------- pages over the list ---------- */
function go(id) { from = document.activeElement; history.pushState({ id }, '', '#' + (id === 'settings' ? 'settings' : 'note')); view(id); }
async function view(id) {
  open = id && id !== 'settings' ? id : ''; settings = id === 'settings'; const p = $('page');
  if (!id) { p.hidden = true; p.replaceChildren(); document.body.style.overflow = ''; $('home').inert = false; await draw(); const b = from && from.dataset && from.dataset.id && document.querySelector('[data-id="' + from.dataset.id + '"]'); (b || $('cog')).focus({ preventScroll: true }); return; }
  p.replaceChildren(); p.dataset.sum = ''; p.hidden = false; p.scrollTop = 0; document.body.style.overflow = 'hidden'; $('home').inert = true; settings ? await setup() : await page(id); const b = p.querySelector('.back button'); if (b) b.focus({ preventScroll: true });
}
addEventListener('popstate', e => view(e.state && e.state.id)); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('page').hidden) history.back(); });
const back = (...more) => el('div', { cls: 'back' }, el('button', { on: () => history.back() }, APP.soft ? 'Back' : '\u2190 Back'), ...more);
const http = u => /^https?:\/\//i.test(u || '');
function report(r, idea) {
  const cite = n => { const s = r.sources.find(s => s.n === n); return s && http(s.url) ? el('sup', {}, el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Source ' + n + ': ' + s.title }, String(n))) : ''; };
  const sec = (h, ...k) => k.flat().filter(Boolean).length ? el('section', {}, el('h2', {}, h), ...k) : '', fold = (h, n, ...k) => !APP.soft ? sec(h, ...k) : k.flat().filter(Boolean).length ? el('details', { cls: 'fold' }, el('summary', {}, el('span', {}, h), n ? el('small', {}, String(n)) : ''), el('div', {}, ...k)) : '', shade = { 'Build it': 'mint', 'Worth a closer look': 'butter', 'Improve what exists': 'peach', 'Already solved': 'sky', 'Leave it': 'lilac' }, P = t => t ? el('p', {}, t) : '', B = (b, t) => t ? el('p', {}, el('b', {}, b + ' '), t) : '', word = { strong: 'Strong evidence', some: 'Some evidence', weak: 'Weak evidence', good: 'Good', okay: 'Okay', poor: 'Poor' };
  const all = [el('div', { cls: 'call' + (APP.soft ? ' ' + (shade[r.verdict.call] || 'butter') : '') }, el('h2', {}, r.verdict.call), P(r.verdict.why)),
    sec(idea ? 'The problem it solves' : 'The problem', B('Who has it.', r.problem.who), B('How common.', r.problem.how_common), B('Why it happens.', r.problem.why_it_happens)),
    fold('What research says', r.research.length, r.research.map(f => el('div', { cls: 'find' }, el('span', { cls: 'tag ' + f.strength }, word[f.strength]), el('p', {}, f.finding, cite(f.source))))),
    fold('What already exists', r.existing.length, r.existing.map(e => el('div', { cls: 'find' }, el('h3', {}, e.name, cite(e.source)), el('p', { cls: 'soft' }, [e.maker, e.price].filter(Boolean).join(', ')), el('span', { cls: 'tag ' + e.rating }, word[e.rating]), P(e.good), B('But:', e.bad)))),
    sec('The gap', P(r.gap)),
    sec(r.ideas.length > 1 ? 'Better ideas' : 'A better idea', r.ideas.map(i => el('div', { cls: 'find' }, el('h3', {}, i.name), P(i.how), B('Why it is better.', i.better_because), i.materials.map(m => el('div', { cls: 'mat' }, el('b', {}, m.what), m.why ? el('div', {}, m.why) : '', m.watch ? el('div', { cls: 'soft' }, 'Watch: ' + m.watch) : '')), B('Rough cost.', i.cost)))),
    fold('Safety', r.safety.length, r.safety.length ? el('ul', { cls: 'dots' }, r.safety.map(s => el('li', {}, s))) : ''),
    fold('Can it be defended?', 0, r.defend.level ? el('p', {}, el('b', {}, r.defend.level[0].toUpperCase() + r.defend.level.slice(1) + '. '), r.defend.why) : ''),
    sec('What to do next', r.next.length ? el('ol', {}, r.next.map(s => el('li', {}, s))) : ''),
    fold('Not sure about', r.unsure.length, r.unsure.length ? el('ul', { cls: 'dots' }, r.unsure.map(s => el('li', {}, s))) : ''),
    fold('Sources', r.sources.length, r.sources.length ? el('ol', { cls: 'src' }, r.sources.map(s => el('li', { value: s.n || undefined }, el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title)))) : '')].filter(Boolean);
  return APP.soft ? [...all.filter(e => e.className !== 'fold'), ...all.filter(e => e.className === 'fold')] : all;
}
function plain(i) {
  const r = i.c.report, o = [title(i), '', i.h.statement || i.c.statement || i.h.raw]; if (i.c.idea) o.push('', 'Idea: ' + i.c.idea); for (const m of i.more) o.push('', (m.by ? m.by + ': ' : '') + m.text); if (!r) return o.join('\n');
  const S = (h, l) => { l = l.filter(Boolean); if (l.length) o.push('', h.toUpperCase(), ...l); }, c = n => n ? ' [' + n + ']' : '';
  S('Verdict', [r.verdict.call, r.verdict.why]); S('The problem', [r.problem.who, r.problem.how_common, r.problem.why_it_happens]); S('What research says', r.research.map(f => '- ' + f.finding + ' (' + f.strength + ' evidence)' + c(f.source))); S('What already exists', r.existing.map(e => '- ' + [e.name, e.maker, e.price].filter(Boolean).join(', ') + '. ' + e.good + (e.bad ? ' But: ' + e.bad : '') + c(e.source))); S('The gap', [r.gap]);
  S('Ideas', r.ideas.map(d => '- ' + d.name + ': ' + d.how + (d.better_because ? ' Better because: ' + d.better_because : '') + (d.materials.length ? ' Materials: ' + d.materials.map(m => m.what + (m.watch ? ' (watch: ' + m.watch + ')' : '')).join('; ') + '.' : '') + (d.cost ? ' Cost: ' + d.cost : ''))); S('Safety', r.safety.map(s => '- ' + s)); S('Can it be defended?', [[r.defend.level, r.defend.why].filter(Boolean).join('. ')]); S('Next', r.next.map((s, k) => (k + 1) + '. ' + s)); S('Not sure about', r.unsure.map(s => '- ' + s)); S('Sources', r.sources.map(s => s.n + '. ' + s.title + ' ' + s.url)); return o.join('\n');
}
async function give(text, name, btn) { const was = btn.textContent; try { if (navigator.share) { await navigator.share({ title: name, text }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; } catch { btn.textContent = 'Could not copy'; } setTimeout(() => { btn.textContent = was; }, 1800); }
async function page(id, soft) {
  const i = await Box.one(id), p = $('page'); if (!i || i.gone) { if (!p.hidden && open === id) history.back(); return; }
  const sum = JSON.stringify([i.h, i.c, i.more, brain]); if (soft && (p.dataset.sum === sum || (p.contains(document.activeElement) && /TEXTAREA|SELECT|INPUT/.test(document.activeElement.tagName)) || [...p.querySelectorAll('textarea')].some(t => t.value && t.value !== t.defaultValue))) return;
  const y = p.scrollTop, spots = [...p.querySelectorAll('details')].map(d => d.open), r = i.c.report, change = async (ch) => { await Box.edit(id, ch); p.dataset.sum = ''; await page(id); await draw(); push(); };
  p.dataset.sum = sum; if (r) { const seen = await Box.get('seen') || {}; if (seen[id] !== i.c.d) { seen[id] = i.c.d; await Box.set('seen', seen); } }
  const sel = el('select', { 'aria-label': 'Category', onchange: () => { sel.blur(); change({ h: { cat: sel.value } }); } }, ...(catOf(i) ? [] : [el('option', { value: '' }, 'Pick a category')]), ...APP.cats.map(c => el('option', { value: c, selected: c === catOf(i) }, c)));
  const kind = APP.ideas && !ex(i) ? el('select', { 'aria-label': 'Trouble or idea', onchange: () => { kind.blur(); change({ h: { kind: kind.value } }); } }, ...(i.h.kind || i.c.kind ? [] : [el('option', { value: '' }, 'Trouble or idea?')]), ...[['trouble', 'Trouble'], ['idea', 'Idea']].map(([v, t]) => el('option', { value: v, selected: v === (i.h.kind || i.c.kind) }, t))) : '';
  const more = el('textarea', { rows: 3, 'aria-label': 'Add a thought', placeholder: ex(i) ? '' : 'Something else you noticed, or an idea' }), raw = el('textarea', { rows: 4, 'aria-label': 'What was said', defaultValue: i.h.raw }), [s, k] = status(i, { [id]: i.c.d }), st = i.c.st || stage(i);
  const nudge = st && !ex(i) ? el('div', { cls: 'tip' }, el('b', { cls: k }, s), el('p', {}, i.c.st === 'stuck' ? i.c.err : i.c.st ? 'You can close the app. It carries on.' : !brain ? 'Connect Claude and it takes it from here.' : brain === 'plan' ? 'Claude picks it up on its next visit.' : 'It starts in a moment.'), i.c.st === 'stuck' ? el('button', { cls: 'yes', on: () => change(i.c.title ? { h: { again: Math.max(Date.now(), i.c.d + 1) } } : { h: { words: Math.max(Date.now(), i.c.w + 1), again: Math.max(Date.now(), i.h.again + 1) } }) }, 'Try again') : !brain && !i.c.st ? el('button', { cls: 'yes', on: () => { history.replaceState({ id: 'settings' }, '', '#settings'); view('settings'); } }, 'Connect Claude') : '') : '';
  const copy = el('button', { cls: 'wide', on: () => give(plain(i), title(i), copy) }, 'Send or copy it'), bin = el('button', { cls: 'wide bad', on: async () => { if (bin.dataset.sure) { await Box.edit(id, { gone: 1 }); history.back(); push(); } else { bin.dataset.sure = 1; bin.textContent = 'Tap again to delete it' + (APP.people ? ' for both of you' : ''); setTimeout(() => { delete bin.dataset.sure; bin.textContent = 'Delete'; }, 4000); } } }, 'Delete');
  p.replaceChildren(back(), el('h1', {}, title(i)), el('p', { cls: 'meta' }, ex(i) ? 'A worked example, so you can see what comes back. ' : [i.h.by, when(i.h.at), i.c.age].filter(Boolean).join(', ') + ' ', kind, kind ? ' ' : '', sel),
    i.h.statement || i.c.statement ? el('p', { cls: 'lead' }, i.h.statement || i.c.statement) : '', i.c.idea ? el('div', { cls: 'idea' }, el('b', {}, 'Your idea. '), i.c.idea) : '',
    i.more.length ? el('div', {}, i.more.map(m => el('div', { cls: 'said' }, m.text, el('small', {}, [m.by, when(m.at)].filter(Boolean).join(', '))))) : '',
    ex(i) ? '' : el('details', {}, el('summary', {}, 'What was said'), raw, el('div', { cls: 'pair' }, el('button', { cls: 'yes', on: () => { const v = raw.value.trim(); if (v && v !== i.h.raw) { raw.blur(); raw.defaultValue = raw.value; change({ h: { raw: v, words: Math.max(Date.now(), i.c.w + 1) } }); } } }, 'Fix the words'))),
    nudge ? el('div', { style: 'margin-top:18px' }, nudge) : '', ...(r ? report(r, isIdea(i)) : []),
    ...(ex(i) ? [] : [el('h2', {}, 'Add a thought'), el('div', { style: 'margin-top:10px' }, more), el('button', { cls: 'wide yes', on: () => { const v = more.value.trim(); if (!v) return more.focus(); more.value = ''; more.blur(); change({ more: v, h: { words: Math.max(Date.now(), i.c.w + 1) } }); } }, 'Add it'),
      r && !stage(i) && !i.c.st ? el('button', { cls: 'wide', on: () => change({ h: { again: Math.max(Date.now(), i.c.d + 1) } }) }, 'Research it again') : '']), copy, bin);
  [...p.querySelectorAll('details')].forEach((d, n) => { d.open = !!spots[n]; }); p.scrollTop = y;
}
async function setup() {
  const p = $('page'), key = await Box.get('key'), conn = await Box.get('conn'), ck = await Box.get('claude'), me = await Box.get('me'); brain = await Box.get('brain') || '';
  const link = location.origin + '/#k=' + key + (conn ? '&c=' + conn : ''), url = conn ? (APP.api || location.origin) + '/mcp/' + conn : '';
  const text = `Set up a scheduled task that runs every 3 hours from 9 am to 9 pm, India time. Each time: use the ${APP.name} connector and call next_troubles. If it doesn't answer, wait a minute and try again, because it naps. For each note it returns, do the task it describes, with web search, and save it with the tool it names. Then call next_troubles again, until nothing is waiting or you have finished three reports. Once it's set up, do the first round right here in this chat.`;
  const cp = (what, name) => { const b = el('button', { cls: 'wide yes', on: async () => { try { await navigator.clipboard.writeText(what); b.textContent = 'Copied'; } catch { b.textContent = 'Press and hold the text to copy it'; } setTimeout(() => { b.textContent = name; }, 2000); } }, name); return b; };
  const who = el('input', { value: me || '', maxLength: 40, autocomplete: 'given-name', onchange: () => Box.set('me', who.value.trim()) }), k = el('input', { type: 'password', autocomplete: 'off', placeholder: 'sk-ant-\u2026', 'aria-label': 'Claude API key' }), said = el('p', { cls: 'soft', role: 'status' }, ck ? 'A key is saved on this phone.' : '');
  const send = el('button', { cls: 'wide yes', on: () => give(link, APP.name, send) }, 'Send the link');
  p.replaceChildren(back(), el('h1', {}, 'Connect Claude'), el('p', { cls: 'lead' }, brain === 'plan' ? 'Claude is connected through your Claude plan.' : brain === 'key' ? 'Claude is connected with an API key.' : 'Claude writes up each note, sorts it, then researches it. Pick one way to connect.'),
    el('h2', {}, 'With your Claude plan'), el('p', {}, 'Best if you already pay for Claude. It visits every few hours, out of your plan\u2019s own limits, with nothing extra to pay.'),
    ...(url ? [el('ol', {}, el('li', {}, 'On a computer, open claude.ai/plugins, press Add, then Add custom connector. Name it ' + APP.name + ' and paste this link. In Claude\u2019s Android app it is under Settings, Connectors, +.', el('code', {}, url), cp(url, 'Copy the link')), el('li', {}, 'When Claude asks about ' + APP.name + ', choose Always allow, so that it can work while you are away.'), el('li', {}, 'Start a new chat in Claude and send this.', el('code', {}, text), cp(text, 'Copy the message')))] : [el('p', { cls: 'soft' }, 'This phone does not have the connector link. Open the full link that you were sent.')]),
    el('h2', {}, 'Or with an API key'), el('p', {}, 'Faster: a report is ready in minutes. Anthropic charges you for each one. The key stays on this phone and is never written down on the server, so if nobody has opened the app for a while, work starts when this phone opens it.'), el('div', { style: 'margin-top:10px' }, k),
    el('div', { cls: 'pair' }, el('button', { cls: 'yes', on: async () => { const v = k.value.trim(); if (!/^sk-ant-[\w-]{20,300}$/.test(v)) { said.textContent = 'That does not look like a Claude API key. It starts with sk-ant-'; return; } k.value = ''; await Box.set('claude', v); said.textContent = 'Saved. Claude starts on your notes now.'; push(); } }, 'Save the key'), ck ? el('button', { on: async () => { await Box.set('claude', ''); said.textContent = 'Removed.'; push(); } }, 'Remove it') : ''), said,
    ...(APP.people ? [el('h2', {}, 'The other phone'), el('p', {}, 'Send this link to the person you share the list with. Anyone who has it can read and add notes, so keep it between you.'), send, el('h2', {}, 'Your name'), el('div', { style: 'margin-top:10px' }, who)] : []),
    el('h2', {}, 'Your voice'), el('p', {}, 'Your phone\u2019s own speech service turns your voice into words. The recording is not kept, only the words.'));
}
$('cog').onclick = () => go('settings');

/* ---------- start ---------- */
async function linked(h) { h = h || location.hash; const m = h.match(/k=([\w-]{16,80})/), c = h.match(/c=([\w-]{16,80})/); if (!m) return; if (await Box.get('key') !== m[1]) { await Box.set('epoch', ''); await Box.set('seq', 0); } await Box.set('key', m[1]); await Box.set('bad', 0); if (c) await Box.set('conn', c[1]); if (standalone || !ios) history.replaceState(null, '', '/'); else { const l = document.querySelector('link[rel=manifest]'); if (l) l.remove(); } }   // an iPhone's home screen copy starts from this very address, key and all
(async () => {
  await linked(); if (/^#(note|settings)/.test(location.hash)) history.replaceState(null, '', '/');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  setLang(await Box.get('lang') || 'en-IN'); const d = await Box.get('draft'); if (d) await keep(d); await draw(); push();
})();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; draw(); }); addEventListener('appinstalled', () => { ask = null; draw(); });
addEventListener('hashchange', async () => { const m = location.hash.match(/k=([\w-]{16,80})/); if (m && m[1] !== await Box.get('key')) location.reload(); }); addEventListener('online', push);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (talking) stop(); } else { last = Date.now(); push(); } });
