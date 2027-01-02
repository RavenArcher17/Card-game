// A page for looking through every card and listing what to change. It uses the game's own files for the cards themselves.
// Marks are kept on this device and, when it can, in the page's database ("marks", one document per card), where Claude can read them.
import { $, $$, card, back, esc, label, sheet, toast } from './js/ui.js';
import { art } from './js/art.js';
import { CARDS, DREAMERS, HOUR, MOTH, FAMILIES, STARTERS, RARITY } from './js/cards.js';
const KEY = 'lull.review.v1', FAMS = ['lamp', 'sleep', 'clock', 'moth', 'any'], app = $('#app'), BACK = { id: 'card-back', name: 'Card back', fam: 'any', back: true, say: '' };
const LIST = [...FAMS.flatMap(f => [...DREAMERS, ...CARDS].filter(c => c.fam === f).sort((a, b) => (b.type === 'dreamer') - (a.type === 'dreamer') || a.h - b.h)), HOUR, MOTH, BACK], BY = new Map(LIST.map(c => [c.id, c]));
const DECK = {}; for (const f in STARTERS) for (const id of [STARTERS[f].dreamer, ...STARTERS[f].cards, 'quiet-hour']) (DECK[id] ||= new Set()).add(FAMILIES[f].name);
const face = (c, o) => c.back ? back() : card(c, o);
// what you can ask for. ok: it's fine as it is
const ASKS = c => c.back ? [['day', 'Redo the art']] : c.folk ? [['day', 'Redo day art'], ['night', 'Redo night art'], ['card', 'Change the card']] : [['day', 'Redo the art'], ['card', 'Change the card']];
// ---------- keeping the marks: { id: { ok, day, night, card, note, t } } ----------
const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const kept = read(), M = kept.marks || {}, unsent = new Set(kept.unsent || []); let last = kept.last || '', db = null, where = 'wait', timer = 0, sending = false;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ marks: M, unsent: [...unsent], last })); } catch { /* full or blocked */ } };
const of = id => M[id] || {}, asked = id => { const m = of(id); return !!(m.day || m.night || m.card || (m.note || '').trim()); }, seen = id => asked(id) || !!of(id).ok;
const clean = m => ({ ok: !!m.ok, day: !!m.day, night: !!m.night, card: !!m.card, note: String(m.note || '').slice(0, 2000), t: +m.t || 0 });
function mark(id, change) { M[id] = clean({ ...of(id), ...change, t: Date.now() }); unsent.add(id); keep(); tell(); clearTimeout(timer); timer = setTimeout(send, 700); }
async function send() {
  if (!db || sending) return; sending = true;
  try { for (const id of [...unsent]) { const m = of(id); await db.doc('marks/' + id).set(clean(m)); if (of(id).t === clean(m).t) unsent.delete(id); keep(); } where = 'ok'; }
  catch { where = 'here'; clearTimeout(timer); timer = setTimeout(send, 15000); }
  sending = false; tell(); if (where === 'ok' && unsent.size) send();
}
const status = () => where === 'wait' ? 'Looking for your saved marks…' : where === 'here' ? 'Your marks are saved on this device. Use Copy my list to send them.' : unsent.size ? 'Saving…' : 'Your marks are saved. Claude can read them too.';
const tell = () => { const o = $('.saved'); if (o) o.textContent = status(); };
async function connect() {
  const late = setTimeout(() => { if (where === 'wait') { where = 'here'; tell(); } }, 10000);
  try {
    db = await globalThis.claude?.use?.('db') || null; if (!db) { clearTimeout(late); where = 'here'; return tell(); }
    db.collection('marks').onSnapshot(s => {
      if (s.metadata?.fromCache) return; clearTimeout(late); let news = false;
      for (const d of s.docs) { const m = clean(d.data()); if (BY.has(d.id) && m.t > (of(d.id).t || 0)) { M[d.id] = m; unsent.delete(d.id); news = true; } }
      where = 'ok'; keep(); tell(); if (unsent.size) send(); if (news && document.activeElement?.tagName !== 'TEXTAREA') draw(true);
    }, () => { clearTimeout(late); where = 'here'; tell(); });
  } catch { clearTimeout(late); where = 'here'; tell(); }
}
// ---------- the list to send ----------
const wants = id => { const c = BY.get(id), m = of(id); return [...ASKS(c).filter(([k]) => m[k]).map(([, t]) => t), ...(m.note.trim() ? [`“${m.note.trim()}”`] : [])].join('. '); };
const text = () => { const a = LIST.filter(c => asked(c.id)); return a.length ? `Lull card changes (${a.length})\n\n` + a.map(c => `${c.name}: ${wants(c.id)}`).join('\n') : ''; };
async function mine() {
  const t = text(); const v = await sheet(t ? `<h2>My list</h2><div class="out">${esc(t)}</div><button class="go" data-v="copy">Copy my list</button><button class="ghost" data-v="x">Close</button>` : '<h2>My list</h2><p>Nothing yet. Open a card and ask for new art or a change, and it’ll be listed here.</p><button class="go" data-v="x">OK</button>', { cls: 'mid' });
  if (v === 'copy') try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into the chat.'); } catch { toast('Press and hold the list to copy it.'); mine(); }
}
// ---------- every card ----------
let fam = 'all', show = 'all', find = '', top = 0;
const within = () => LIST.filter(c => (fam === 'all' || c.fam === fam) && (show === 'all' || (show === 'asked' ? asked(c.id) : !seen(c.id))) && (!find || c.name.toLowerCase().includes(find.toLowerCase())));
const near = window.IntersectionObserver && new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { $$('image[data-src]', e.target).forEach(x => { x.setAttribute('href', x.dataset.src); x.removeAttribute('data-src'); }); near.unobserve(e.target); } }), { rootMargin: '500px' });
const tabs = (name, now, a) => `<div class="pick" role="group" aria-label="${name}">${a.map(([k, t]) => `<button data-${name}="${k}" aria-pressed="${now === k}">${t}</button>`).join('')}</div>`;
const say = c => asked(c.id) ? ASKS(c).filter(([k]) => of(c.id)[k]).map(([, t]) => t).join(', ') || 'Has a note' : of(c.id).ok ? 'Good' : '';
function cards() {
  const a = within(), html = a.map(c => `<button data-card="${c.id}" class="${asked(c.id) ? 'todo' : of(c.id).ok ? 'ok' : ''}" aria-label="${esc(c.back ? c.name : label(c))} ${say(c)}">${face(c)}<small>${esc(c.name)}${say(c) ? `<br>${say(c)}` : ''}</small></button>`).join('');
  $('.all').innerHTML = (near ? html.replaceAll('<image href=', '<image data-src=') : html) || `<p class="none-yet">${show === 'asked' ? 'You haven’t asked for any changes yet.' : show === 'new' && !find ? 'You’ve looked at all of these.' : 'No cards match.'}</p>`;
  near?.disconnect(); $$('.all>button').forEach(x => near?.observe(x));
}
function grid() {
  const n = LIST.filter(c => seen(c.id)).length, go = LIST.find(c => c.id === last && !seen(c.id)) || LIST.find(c => !seen(c.id));
  app.innerHTML = `<main class="rv"><h1>Lull card review</h1><p>${n ? `You’ve marked ${n} of ${LIST.length} cards.` : `All ${LIST.length} cards. Tap one to see it up close, by day and by night.`}</p>
    <div class="todo2">${go ? `<button class="go" data-card="${go.id}">${n ? 'Carry on' : 'Start at the beginning'}</button>` : ''}<button data-do="mine">My list (${LIST.filter(c => asked(c.id)).length})</button></div>
    <input id="find" type="search" placeholder="Find a card by name" aria-label="Find a card by name" autocomplete="off" value="${esc(find)}">
    ${tabs('fam', fam, [['all', 'Every family'], ...FAMS.map(f => [f, FAMILIES[f].name])])}${tabs('show', show, [['all', 'All cards'], ['new', 'Not marked yet'], ['asked', 'Changes wanted']])}
    <p class="saved" role="status">${status()}</p><div class="all"></div></main>`;
  cards(); scrollTo(0, top); $('#find').oninput = e => { find = e.target.value; cards(); };
}
// ---------- one card ----------
let night = false, on = '';
const order = () => { const a = within(); return a.some(c => c.id === on) ? a : LIST; }; let path = LIST;
function one(c, same) {
  if (!same) night = false; const i = path.indexOf(c), m = of(c.id), d = DECK[c.id]; last = c.id; keep();
  app.innerHTML = `<main class="one"><header><button class="sq" data-do="back" aria-label="Back to every card"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><p>${i + 1} of ${path.length}</p></header>
    ${c.folk ? `<button class="show" data-do="turn" aria-label="Turn to ${night ? 'day' : 'night'}">${face(c, { size: 'big', night })}</button><div class="side" role="group" aria-label="Day or night"><button data-side="" aria-pressed="${!night}">${art(c, false)}Day</button><button data-side="1" aria-pressed="${night}">${art(c, true)}Night</button></div>` : face(c, { size: 'big' })}
    ${c.say && !face(c, { size: 'big' }).includes('"flavour"') ? `<p class="say">${c.say}</p>` : ''}<p class="where">${[c.back ? '' : c.token ? 'Not in packs' : RARITY[c.r]?.name, d ? `In your printed ${d.size > 1 ? 'starter decks' : [...d][0] + ' deck'}` : ''].filter(Boolean).join('. ')}</p>
    <h2>${esc(c.name)}</h2><div class="marks2">${ASKS(c).map(([k, t]) => `<button data-ask="${k}" aria-pressed="${!!m[k]}">${t}</button>`).join('')}</div>
    <textarea id="note" maxlength="2000" aria-label="What should change?" placeholder="What should change? For example: make the hat red, cost 3 hours">${esc(m.note || '')}</textarea><p class="saved" role="status">${status()}</p></main>
    <nav class="foot"><div><button data-step="-1" ${i ? '' : 'disabled'}>Back</button><button class="go" data-do="good" aria-pressed="${!!m.ok}">${asked(c.id) ? 'Done, next' : 'Looks good'}</button><button data-step="1" ${i < path.length - 1 ? '' : 'disabled'}>Skip</button></div></nav>`;
  $('#note').oninput = e => { mark(c.id, { note: e.target.value, ok: false }); $('.foot .go').textContent = asked(c.id) ? 'Done, next' : 'Looks good'; };
  for (const x of [path[i + 1], path[i + 2]]) if (x) { const h = document.createElement('div'); h.innerHTML = face(x); const s = h.querySelector('image')?.getAttribute('href'); if (s) new Image().src = s; }
}
const move = n => { const c = path[path.findIndex(c => c.id === on) + n]; if (c) location.replace('#' + c.id); else location.hash = 'all'; };
function draw(same) {
  const c = BY.get(location.hash.slice(1)); if (!c) { on = ''; return grid(); }
  if (!on) { on = c.id; path = order(); } const stay = same === true && on === c.id; on = c.id; if (!path.includes(c)) path = LIST; one(c, stay); if (!stay) scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!d || b.closest('.veil')) return; const c = BY.get(on);
  if (d.card) { top = scrollY; location.hash = d.card; } else if (d.fam) { fam = d.fam; top = 0; const x = b.parentElement.scrollLeft; grid(); $('.pick').scrollLeft = x; } else if (d.show) { show = d.show; top = 0; grid(); }
  else if (d.do === 'mine') mine(); else if (d.do === 'back') location.hash = 'all'; else if (d.step) move(+d.step);
  else if (d.do === 'turn') { night = !night; one(c, true); } else if ('side' in d) { night = !!d.side; one(c, true); }
  else if (d.ask) { mark(on, { [d.ask]: !of(on)[d.ask], ok: false }); if (d.ask === 'night') night = true; else if (d.ask === 'day') night = false; one(c, true); }
  else if (d.do === 'good') { if (!asked(on)) mark(on, { ok: true }); move(1); }
});
addEventListener('keydown', e => { if (!on || e.target.matches('textarea,input') || $('.veil')) return; if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft' && path[0].id !== on) move(-1); });
addEventListener('hashchange', draw); document.addEventListener('visibilitychange', () => { if (document.hidden) send(); });
const hot = globalThis.claude?.hot, start = x => { ({ fam = 'all', show = 'all', find = '', top = 0 } = x || {}); draw(); connect(); };
hot?.snapshot?.(() => ({ fam, show, find, top: on ? top : scrollY })); if (hot?.ready) hot.ready(start); else start(hot?.data);
