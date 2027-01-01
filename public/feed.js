'use strict';
/* Watching: the reels of one subject, or of everything, one a page, swipe up for the next. Nothing is copied or kept: Instagram's and YouTube's own players show them. */
{
const $ = id => document.getElementById(id), TOP = 54, FOOT = 155;            // height of the maker's line over Instagram's picture, and of the lines under it
const el = (tag, at, ...kids) => { const n = document.createElement(tag); for (const k in at || {}) k.startsWith('on') ? n.addEventListener(k.slice(2), at[k]) : n.setAttribute(k, at[k]); n.append(...kids.filter(Boolean)); return n; };
const room = $('feed'), roll = $('roll');
let list = [], pages = [], at = -1, key = null, W = 0, H = 0, t0 = 0, went = [];

/* what a link is: a film Instagram shows, pictures it shows, a YouTube film, or only a page */
function what(u) {
  let x; try { x = new URL(u); } catch (e) { return null; } if (!/^https?:$/.test(x.protocol)) return null;
  const host = x.hostname.replace(/^(www|m)\./, ''), p = x.pathname.split('/').filter(Boolean);
  if (host === 'instagram.com') { const i = p.findIndex(s => /^(reels?|p|tv)$/.test(s)), id = p[i + 1]; if (i >= 0 && /^[\w-]{5,40}$/.test(id || '')) return { in: 'Instagram', id, post: p[i] === 'p' }; return { in: 'Instagram' }; }
  const y = host === 'youtu.be' ? p[0] : /^(music\.)?youtube\.com$/.test(host) ? (/^(shorts|embed|live)$/.test(p[0]) ? p[1] : x.searchParams.get('v')) : '';
  if (/^[\w-]{11}$/.test(y || '')) return { in: 'YouTube', id: y, tall: p[0] === 'shorts' };
  return { in: host === 'youtu.be' || /youtube\.com$/.test(host) ? 'YouTube' : '' };
}
const mine = { get: () => { try { return JSON.parse(localStorage.getItem('ideabed-feed')) || {}; } catch (e) { return {}; } }, set: v => { try { localStorage.setItem('ideabed-feed', JSON.stringify(v)); } catch (e) {} } };
const line = t => { const s = String(t || '').trim(), m = s.match(/^.{24,}?[.!?](?=\s|$)/); return m ? m[0] : s; };

function page(x) {
  const w = what(x.url), plays = !!(w && w.id) && x.play !== 0, name = w && w.in;
  const open = (big, t) => el('a', { class: big ? 'openbig' : 'openbig quiet', href: x.url, target: '_blank', rel: 'noopener noreferrer' }, t);
  const where = name ? 'Open in ' + name : 'Open', pic = el('div', { class: 'art', 'aria-hidden': 'true' }, Bed.pic(x));
  const stage = el('div', { class: 'stage' }), chip = key === '' && el('button', { class: 'chip', style: '--c:' + Bed.tone(x.s), onclick: () => x.loose ? 0 : enter(x.s, x.id) }, Bed.name(x.s));
  const P = { x, w, plays, stage, frame: null, ok: false, tall: w && (w.in === 'YouTube' ? w.tall : !w.post) };
  if (x.loose && chip) chip.disabled = true;
  if (plays) stage.append(pic, P.late = el('div', { class: 'late', hidden: '' }, P.why = el('p', {}), open(1, where)));
  else stage.append(el('div', { class: 'told' }, pic, x.what || x.note ? el('p', { class: 'big' }, x.what || x.note) : '', x.take ? el('p', { class: 'more' }, x.take) : '', open(1, where), w && w.id ? el('p', { class: 'why' }, name + ' does not let this one play in here.') : ''));
  P.el = el('section', { class: 'page', 'aria-label': x.title }, stage, el('div', { class: 'words' }, chip, el('h2', {}, x.title), plays ? el('p', {}, line(x.what || x.note)) : ''));
  return P;
}

/* as large as the phone allows: an upright reel stands in the middle of Instagram's picture box, so that box may be wider than the screen */
function size(P) {
  const f = P.frame; if (!f) return; const h = P.stage.clientHeight, w = W;
  if (P.w.in === 'YouTube') { const r = P.tall ? 9 / 16 : 16 / 9, fw = Math.min(w, h * r); Object.assign(f.style, { width: fw + 'px', height: fw / r + 'px' }); return; }
  let bw = Math.min(P.tall ? w + 84 : w, (h - TOP) / 1.25, 640), bh = bw * 1.25;
  if (P.flat) { bw = Math.min(w, 640); bh = Math.min(h - TOP, bw * P.flat); }
  /* of the white line on top only the maker's name stays, as a small tag; then the picture */
  const cut = Math.max(0, (bw - w) / 2), a = cut + (cut ? 4 : 6), b = a + Math.min(240, w - 20), t = 5, u = TOP - 5, r = 12, H1 = TOP + bh;
  Object.assign(f.style, { width: bw + 'px', height: H1 + 'px', clipPath: `path("M${a + r} ${t}H${b - r}A${r} ${r} 0 0 1 ${b} ${t + r}V${u - r}A${r} ${r} 0 0 1 ${b - r} ${u}H${a + r}A${r} ${r} 0 0 1 ${a} ${u - r}V${t + r}A${r} ${r} 0 0 1 ${a + r} ${t}ZM0 ${TOP + 1}H${bw}V${H1}H0Z")` });
}
function load(i) {
  const P = pages[i]; if (!P || !P.plays || P.frame) return; const y = P.w.in === 'YouTube';
  const f = P.frame = el('iframe', { title: P.x.title, scrolling: 'no', allow: 'encrypted-media; fullscreen; picture-in-picture; autoplay', allowfullscreen: '', ...(y ? { referrerpolicy: 'strict-origin-when-cross-origin' } : { referrerpolicy: 'no-referrer' }) });
  P.ok = P.no = false; P.late.hidden = true; P.why.textContent = P.w.in + ' does not answer here.'; f.src = y ? `https://www.youtube-nocookie.com/embed/${P.w.id}?playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : `https://www.instagram.com/${P.w.post ? 'p' : 'reel'}/${P.w.id}/embed/`;
  f.onload = () => { f.classList.add('on'); if (y) for (const m of [{ event: 'listening' }, { event: 'command', func: 'addEventListener', args: ['onError'] }]) try { f.contentWindow.postMessage(JSON.stringify({ ...m, id: P.w.id, channel: 'widget' }), 'https://www.youtube-nocookie.com'); } catch (e) {} };
  P.stage.append(f); size(P); clearTimeout(P.t); P.t = setTimeout(() => { if (!P.ok && P.frame === f) P.late.hidden = false; }, 6000);
}
function empty(i) { const P = pages[i]; if (!P || !P.frame) return; clearTimeout(P.t); P.frame.remove(); P.frame = null; P.late.hidden = true; }
/* the players say when they stand there, and Instagram how high it is */
addEventListener('message', e => {
  const P = pages.find(p => p.frame && p.frame.contentWindow === e.source); if (!P || !/^https:\/\/www\.(instagram|youtube-nocookie|youtube)\.com$/.test(e.origin)) return;
  P.ok = true; if (!P.no) P.late.hidden = true; P.frame.classList.add('on'); let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch (x) { return; }
  if (P.w.in === 'YouTube' && d && d.event === 'onError') { P.no = true; P.why.textContent = 'YouTube does not let this one play in here.'; P.late.hidden = false; return; }
  const h = P.w.in === 'Instagram' && d && d.type === 'MEASURE' && d.details && +d.details.height; if (!h) return;
  const r = (h - TOP - FOOT) / P.frame.clientWidth; if (r > .3 && r < 1.2 && !P.flat) { P.flat = r < .5 ? 1.25 : r; size(P); }        // wider than 1.91 to 1: Instagram tells the film's height but draws it in the middle of its tall box
});

function settle() {
  const i = Math.max(0, Math.min(pages.length - 1, Math.round(roll.scrollTop / H))); if (i === at && pages[i].frame) return; at = i;
  pages.forEach((p, j) => { p.el.inert = j !== i; if (j !== i && j !== i + 1) empty(j); }); load(i); clearTimeout(t0); t0 = setTimeout(() => { if (at === i) load(i + 1); }, 900);
  $('fn').textContent = (i + 1) + ' of ' + pages.length; $('first').hidden = i === 0;
  const m = mine.get(); m[key || '*'] = pages[i].x.id; mine.set(m);
}
let ts = 0; roll.addEventListener('scroll', () => { clearTimeout(ts); ts = setTimeout(settle, 140); }, { passive: true });
function jump(i, soft) { roll.scrollTo({ top: i * H, behavior: soft && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' }); if (!soft) settle(); }

function show(k, id) {
  key = k; list = Bed.items(k); if (!list.length) return false; $('ft').textContent = k ? Bed.name(k) : 'Everything';
  pages.forEach((p, i) => empty(i)); at = -1; pages = list.map(page); roll.replaceChildren(...pages.map(p => p.el)); room.hidden = false; $('home').inert = true; document.body.dataset.feed = 1; measure();
  const was = id || mine.get()[k || '*'], i = list.findIndex(x => x.id === was); jump(Math.max(0, i)); roll.focus({ preventScroll: true }); return true;
}
const measure = () => { W = roll.clientWidth; H = roll.clientHeight; };
function shut() { pages.forEach((p, i) => empty(i)); clearTimeout(t0); pages = []; at = -1; roll.replaceChildren(); room.hidden = true; $('home').inert = false; delete document.body.dataset.feed; dispatchEvent(new Event('feedshut')); }
/* the phone's own back button walks out too, one step at a time */
function enter(k, id) { const from = key !== null && !room.hidden ? { k: key, id: pages[at] && pages[at].x.id } : null; if (!show(k, id)) return; went.push(from); history.pushState({ feed: k }, ''); }
function leave() { const b = went.pop(); if (b) show(b.k, b.id); else { shut(); key = null; } }
addEventListener('popstate', () => { if (!room.hidden) leave(); });
$('out').onclick = () => history.back();
$('first').onclick = () => jump(0, at < 4);
addEventListener('keydown', e => { if (room.hidden) return; const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); jump(Math.max(0, Math.min(pages.length - 1, at + d)), true); } if (e.key === 'Escape') { e.stopImmediatePropagation(); history.back(); } }, true);
addEventListener('resize', () => { if (room.hidden) return; const i = at; measure(); pages.forEach(size); roll.scrollTo({ top: i * H, behavior: 'instant' }); });
window.Feed = { enter, get open() { return !room.hidden; } };
}
