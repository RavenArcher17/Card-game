// The match screen. It never decides rules: it asks engine.js what is allowed and shows what happened.
import * as E from './engine.js';
import { LEVELS } from './ai.js';
import { $, $$, card, sheet, toast, wait, hrs, icon, ruleHTML, showCard, esc, label } from './ui.js';
import { art } from './art.js';
import { S, save, saveGame, reward, LOSS_COINS } from './store.js';
import * as L from './lesson.js';

let G = null, alive = 0;
const root = () => $('#app'), H = 12;
const other = v => 1 - v, mine = () => G.s.cur === G.me && !G.busy && !G.s.over && (G.mode === 'pass' || G.s.cur === 0);
const them = () => G.names[other(G.me)];
const store = () => G.lesson || saveGame({ v: 1, s: { ...G.s, ev: null }, mode: G.mode, level: G.level, names: G.names, me: G.me, log: G.log.slice(-40), kind: G.kind });

export function start({ decks, mode, level, names, kind }, exit) {
  const s = E.newGame(decks[0], decks[1], Math.random, { first: Math.random() < .5 ? 0 : 1 });
  G = { s, mode, level, names, kind, me: mode === 'pass' ? s.cur : 0, sel: null, pend: null, busy: false, log: [], exit };
  begin(true);
}
/** The guided first round, which then carries on as a normal game against Dozy. */
export function lesson(exit) {
  const s = E.newGame(L.DECKS[0], L.DECKS[1], Math.random); [0, 1].forEach(i => { s.p[i].hand = L.HANDS[i].slice(); s.p[i].dn = s.p[i].deck.length; });
  G = { s, mode: 'ai', level: 'easy', names: ['You', LEVELS.easy.name], me: 0, sel: null, pend: null, busy: false, log: [], exit, lesson: { i: 0, script: L.RIVAL.slice() } };
  begin(false);
}
export function resume(d, exit) { G = { ...d, sel: null, pend: null, busy: false, exit }; begin(false); }
export const valid = d => d?.v === 1 && d.s?.p?.length === 2 && !d.s.over && d.s.p[0].l && Array.isArray(d.log);

async function begin(fresh) {
  const run = ++alive; if (G.mode === 'ai') G.think = LEVELS[G.level].make(Math.random);
  layout(); render(); store();
  if (G.mode === 'pass') await cover();
  else if (fresh) { G.busy = true; render(); await sheet(`<h2>${G.s.cur ? esc(G.names[1]) + ' goes first' : 'You go first'}</h2><p>After that, whoever is further behind on the dial takes the next turn.</p><button class="go" data-v="ok">Start</button>`, { cls: 'mid', dismiss: false }); G.busy = false; render(); }
  if (run === alive) step(run);
}
export function leave() { alive++; G = null; }

function layout() {
  root().innerHTML = `<main class="game">
    <header><button class="sq" id="g-menu" aria-label="Menu">${icon.menu}</button><div class="who them"><b></b><span class="cards"></span></div><div class="round"></div><div class="pts them"></div></header>
    <section class="board">${[0, 1].map(pl => `<div class="place p${pl}"><div class="side them" data-side="them" data-pl="${pl}"></div><button class="drop" data-drop="${pl}"><b></b></button><div class="side us" data-side="us" data-pl="${pl}"></div></div>`).join('')}
      <div class="hub"><div class="score s0"></div><div id="dial"></div><div class="score s1"></div></div></section>
    <section class="tray"><div class="info" aria-live="polite"></div><div class="hand"></div>
      <footer><div class="who us"><b></b></div><div class="pts us"></div><button id="g-rest">Rest <i>1h</i><small>Draw a card</small></button><button id="g-done">Done<small>End round</small></button></footer></section></main>`;
  $('#g-menu').onclick = menu; $('#g-rest').onclick = () => { if (!mine() || G.lesson) return; if (!E.canRest(G.s)) return toast(G.s.p[G.me].dn ? 'Your hand is full.' : 'Your deck is empty.'); act({ k: 'rest' }); };
  $('#g-done').onclick = done; $('.board').onclick = onBoard; $('.hand').onclick = onHand; $('.info').onclick = onInfo;
}
async function done() {
  if (!mine() || G.lesson && !now()?.done) return; const left = H - G.s.p[G.me].t;
  if (left > 2 && await sheet(`<h2>End your round?</h2><p>You still have ${hrs(left)}. ${esc(G.names[other(G.me)])} can use all of theirs.</p><button class="go" data-v="y">End my round</button><button class="ghost" data-v="n">Keep playing</button>`, { cls: 'mid' }) !== 'y') return;
  if (mine()) act({ k: 'done' });
}

// ---------- drawing ----------
const sum = (i, pl) => E.total(G.s, i, pl);
function render(s = G.s) {
  const me = G.me, op = other(me), my = mine(), g = $('.game'); if (!g) return;
  const sel = G.sel, c = sel?.type === 'hand' ? s.p[me].hand[sel.i] : null;
  g.classList.toggle('my', my);
  $('.who.them b').textContent = G.names[op]; $('.who.us b').textContent = G.names[me];
  $('.who.them .cards').textContent = `${s.p[op].hand.length} in hand`;
  $('.pts.them').innerHTML = icon.lantern + s.p[op].pts; $('.pts.us').innerHTML = icon.lantern + s.p[me].pts;
  $('.pts.them').setAttribute('aria-label', s.p[op].pts + ' lanterns'); $('.pts.us').setAttribute('aria-label', s.p[me].pts + ' lanterns');
  $('.round').textContent = `Round ${Math.min(s.bell + 1, 3)} of 3`;
  const aim = aims();
  for (const pl of [0, 1]) {
    side($(`.side.them[data-pl="${pl}"]`), s, op, pl, aim, sel); side($(`.side.us[data-pl="${pl}"]`), s, me, pl, aim, sel);
    const a = E.total(s, op, pl), b = E.total(s, me, pl), v = s.c.value[Math.min(s.bell, 2)];
    $('.score.s' + pl).innerHTML = `<p class="${a > b ? 'win' : ''}"><small>Them</small><b>${a}</b></p><span>${E.PLACES[pl]}<i>${icon.lantern}${v}</i></span><p class="${b > a ? 'win' : ''}"><small>You</small><b>${b}</b></p>`;
    $('.score.s' + pl).setAttribute('aria-label', `${E.PLACES[pl]}: you ${b}, opponent ${a}. Worth ${v}.`);
    const dr = $(`[data-drop="${pl}"]`), can = my && c && !G.pend && placeable(c, pl); dr.classList.toggle('on', !!can); dr.tabIndex = can ? 0 : -1; $('b', dr).innerHTML = can ? preview(s, c, pl) : '';
  }
  dial(s, c ? c.h : sel?.type === 'folk' ? s.c.lullCost : 0);
  const hand = $('.hand'), n = s.p[me].hand.length; hand.style.setProperty('--n', n);
  const hidden = G.hide; hand.innerHTML = s.p[me].hand.map((x, i) => `<button class="hc ${sel?.type === 'hand' && sel.i === i ? 'sel' : ''}" data-i="${i}" data-cid="${hidden ? '' : x.id}" style="--i:${i}" aria-label="${hidden ? 'Hidden card' : esc(label(x))}">${hidden ? '' : card(x, { moon: x.moon })}</button>`).join('') || '<p>No cards in hand. Rest to draw one.</p>';
  $('#g-rest').disabled = $('#g-done').disabled = !my || !!G.pend; info(c); coach();
}
// What playing c at pl would do to the contest there.
function preview(s, c, pl) {
  const t = E.clone(s), me = G.me; if (c.folk) t.p[me].b[pl].push({ c, z: false, id: -1 }); else t.p[me].l[pl].push(c);
  const a = E.total(s, me, pl), b = E.total(t, me, pl), d = b - E.total(t, other(me), pl);
  return `${E.PLACES[pl]}: ${a} → ${b}<small>${lead(d)}</small>`;
}
const lead = d => d > 0 ? `Ahead by ${d}` : d < 0 ? `Behind by ${-d}` : 'Tied';
const standing = () => [0, 1].map(pl => `${E.PLACES[pl]}: ${lead(sum(G.me, pl) - sum(other(G.me), pl)).toLowerCase()}`).join('. ') + '.';
const placeable = (c, pl) => (c.folk || c.fx.linger) && (!c.folk || G.s.p[G.me].b[pl].length < G.s.c.slots);
// Which Folk can be tapped right now as a target.
function aims() {
  if (!mine()) return []; const s = G.s, me = G.me;
  if (G.pend) return G.pend.t.list.map(x => s.p[G.pend.t.i].b[x.pl][x.k].id);
  if (G.sel?.type === 'folk') { const f = s.p[me].b[G.sel.pl].find(x => x.id === G.sel.id); return f && !f.z ? E.lullable(s, G.sel.pl, f).map(k => s.p[other(me)].b[G.sel.pl][k].id) : []; }
  return [];
}
function side(el, s, i, pl, aim, sel) {
  const have = new Map($$('.folk:not(.gone)', el).map(x => [+x.dataset.id, x])), folk = s.p[i].b[pl];
  folk.forEach((f, k) => {
    let x = have.get(f.id);
    if (!x) { x = document.createElement('button'); x.className = 'folk new ' + f.c.fam; x.dataset.id = f.id; x.innerHTML = `<div class="turn ${f.c.moon ? 'moon' : ''}"><div class="end wake">${art(f.c, false, f.c.moon ? 'moonlit' : 'town')}<b>${f.c.w}</b></div><div class="end dream">${art(f.c, true, f.c.moon ? 'moonlit' : 'town')}<b>${f.c.d}</b></div></div><b class="now"></b>`; el.append(x); setTimeout(() => x.classList.remove('new'), 400); }
    have.delete(f.id); const g = E.glow(s, i, pl, f), base = f.z ? f.c.d : f.c.w; x.style.order = k;
    x.classList.toggle('z', f.z); x.classList.toggle('aim', aim.includes(f.id)); x.classList.toggle('sel', sel?.type === 'folk' && sel.id === f.id);
    $('.now', x).textContent = g; $('.now', x).className = 'now ' + (g > base ? 'up' : g < base ? 'down' : '');
    x.setAttribute('aria-label', `${f.c.name}, ${f.z ? 'dreaming' : 'awake'}, Glow ${g}${aim.includes(f.id) ? ', can be chosen' : ''}`);
  });
  for (const x of have.values()) { x.classList.add('gone'); x.tabIndex = -1; setTimeout(() => x.remove(), 450); }
  let m = $('.notes', el); if (!m) { m = document.createElement('div'); m.className = 'notes'; el.append(m); } m.innerHTML = s.p[i].l[pl].map(x => `<span>${x.name} +${x.fx.linger}</span>`).join('');
}
const at = (t, r) => { const a = t / H * 2 * Math.PI - Math.PI / 2; return [60 + r * Math.cos(a), 60 + r * Math.sin(a)].map(v => v.toFixed(1)).join(' '); };
const arc = (t, r) => t <= 0 ? '' : t >= H ? `M60 ${60 - r}A${r} ${r} 0 1 1 59.9 ${60 - r}` : `M60 ${60 - r}A${r} ${r} 0 ${t > H / 2 ? 1 : 0} 1 ${at(t, r)}`;
function dial(s, cost) {
  const el = $('#dial'), me = G.me, op = other(me), a = s.p[me].t, b = s.p[op].t, show = mine() && cost, to = a + cost;
  if (!el.firstChild) el.innerHTML = `<svg viewBox="0 0 120 120" role="img"><circle cx="60" cy="60" r="58" fill="#8a5a34"/><circle cx="60" cy="60" r="54" fill="#fdf3dc"/>${[...Array(12)].map((_, i) => `<path d="M${at(i, 53)}L${at(i, i % 3 ? 50 : 47)}" stroke="#2a1d2b" stroke-width="${i % 3 ? 1.5 : 3}"/>`).join('')}<path class="tm" fill="none"/><path class="ta" fill="none"/><path class="gh" fill="none"/><g class="hb"><circle cx="60" cy="27" r="8.500"/></g><g class="ha"><circle cx="60" cy="16.500" r="9"/></g><g class="gt"><circle cx="60" cy="16.500" r="8"/></g><text x="60" y="57" class="rd" fill="#8f6200"></text><text x="60" y="73" class="st" fill="#bb2f56"></text></svg>`;
  $('.ta', el).setAttribute('d', arc(a, 43.5)); $('.tm', el).setAttribute('d', arc(b, 33)); $('.gh', el).setAttribute('d', show ? arc(to, 43.5) : '');
  const rot = (q, t) => $(q, el).style.transform = `rotate(${Math.min(t, H * 2) * 30}deg)`; rot('.ha', Math.min(a, H)); rot('.hb', Math.min(b, H)); rot('.gt', Math.min(to, H)); $('.gt', el).style.opacity = show ? 1 : 0;
  const n = t => t > H ? '12+' + (t - H) : t; $('.rd', el).textContent = `You ${n(show ? to : a)}`; $('.st', el).textContent = `Them ${n(b)}`;
  $('svg', el).setAttribute('aria-label', `Dial. You are at hour ${a}, opponent at hour ${b}.`);
}
// The line above the hand always says what is going on or what a tap would do.
function info(c) {
  const el = $('.info'), s = G.s, me = G.me, them = esc(G.names[other(me)]); let h;
  const land = cost => { const t = s.p[me].t + cost, o = s.p[other(me)].t; return t >= H && o >= H ? 'Ends the round.' : (t > H ? `Borrows ${hrs(t - H)} from next round. ` : '') + (t < o ? `You go again.` : `${them} goes next.`); };
  if (s.over) h = '<p>The night is over.</p>';
  else if (G.pend) h = `<p><b>${{ lull: 'Choose a Folk to lull', doze: 'Choose one of your waking Folk to turn', wake: 'Choose a dreaming Folk to wake' }[G.pend.t.k]}</b></p><button data-x="skip">Skip</button><button data-x="cancel">Back</button>`;
  else if (G.say && !mine()) h = `<p>${G.say}</p>`;
  else if (!mine()) h = `<p>${them} is thinking…</p>`;
  else if (c) { const direct = !c.folk && !c.fx.linger; h = `<p><b>${c.name}</b> ${ruleHTML(c)} <i>${land(c.h)}</i></p><button data-x="look">View</button>${direct ? '<button class="go" data-x="cast">Play</button>' : ''}`; }
  else if (G.sel?.type === 'folk') { const f = find(G.sel.id); h = f ? `<p><b>${f.f.c.name}</b> ${f.i !== me ? '' : f.f.z ? 'is dreaming, so it can’t lull.' : aims().length ? `can lull a marked Folk for 2 hours. <i>${land(2)}</i>` : 'has nobody here it can lull.'}</p><button data-x="look">View</button>` : ''; }
  else { const t = tip(); h = t ? `<p class="tip">${t[2]}</p><button data-x="tip" data-t="${t[0]}">Got it</button>` : `<p><b>${G.say && G.by === me ? 'You go again.' : 'Your turn.'}</b> ${s.p[other(me)].t >= H ? `${them} has finished, so the rest of the round is yours. ` : ''}${standing()} <i>${H - s.p[me].t} of your 12 hours left.</i></p>`; }
  el.innerHTML = h;
}
const TIPS = [
  ['play', s => true, 'Tap a card, then a place. The hours on it move your marker round the dial.'],
  ['dial', s => s.turns > 1, 'Whoever is further behind on the dial goes next. Small cards keep your turn going.'],
  ['lull', s => [0, 1].some(pl => E.lullable(s, pl).length), 'Tap one of your waking Folk to lull a rival with equal or less Glow. They turn over: dreaming first, then gone.'],
  ['borrow', s => s.p[G.me].t >= 8, 'You can go past 12. The extra hours come off your next round.'],
  ['dream', s => s.bell > 0, 'Everyone turned over at the Bell. Play Folk with a big Dreaming Glow late in a round to use it in the next.'],
];
const tip = () => G.lesson ? null : TIPS.find(([k, ok]) => !S.tips[k] && (!S.learned || k === 'borrow') && ok(G.s));

// ---------- input ----------
const find = id => { for (const i of [0, 1]) for (const pl of [0, 1]) { const k = G.s.p[i].b[pl].findIndex(f => f.id === id); if (k >= 0) return { i, pl, k, f: G.s.p[i].b[pl][k] }; } return null; };
function onHand(e) {
  const b = e.target.closest('.hc'); if (!b) return; const i = +b.dataset.i;
  if (G.lesson) { if (!mine() || G.s.p[0].hand[i].id !== now()?.play || G.sel) return; }
  if (!mine()) { if (!G.hide) { const c = G.s.p[G.me].hand[i]; showCard(c, { moon: c.moon }); } return; }
  G.pend = null; if (G.sel?.type === 'hand' && G.sel.i === i) G.sel = null; else G.sel = { type: 'hand', i }; render();
}
function onBoard(e) {
  if (G.lesson && (!mine() || !lessonTap(e))) return;
  const d = e.target.closest('.drop.on'), b = e.target.closest('.folk'), sd = e.target.closest('.side');
  if (b && !b.classList.contains('gone')) {
    const x = find(+b.dataset.id); if (!x) return;
    if (!mine()) return showCard(x.f.c, { moon: x.f.c.moon });
    if (b.classList.contains('aim')) { if (G.pend) { const a = G.pend.a; return act({ ...a, tg: { pl: x.pl, k: x.k } }); } return act({ k: 'lull', pl: x.pl, i: x.k }); }
    if (G.pend) return toast('That one can’t be chosen.');
    if (G.sel?.type === 'hand' && x.i === G.me) return drop(x.pl); // tapping your own row means "play here"
    G.sel = G.sel?.id === x.f.id ? null : { type: 'folk', id: x.f.id, pl: x.pl }; return render();
  }
  if (d) return drop(+d.dataset.drop); if (sd?.dataset.side === 'us' && G.sel?.type === 'hand') return drop(+sd.dataset.pl);
  if (mine() && G.sel && !G.pend) { G.sel = null; render(); }
}
function drop(pl) {
  if (!mine() || G.sel?.type !== 'hand' || G.pend) return; const c = G.s.p[G.me].hand[G.sel.i];
  if (!c.folk && !c.fx.linger) return cast(); if (!placeable(c, pl)) return toast(`The ${E.PLACES[pl]} is full: four Folk each.`);
  play({ k: 'play', i: G.sel.i, pl }, c);
}
const cast = () => play({ k: 'play', i: G.sel.i, pl: 0 }, G.s.p[G.me].hand[G.sel.i]);
function play(a, c) {
  const t = E.targets(G.s, c, a.pl);
  if (t?.list.length) { G.pend = { a, t }; return render(); }
  if (t && !c.folk && !c.fx.draw) return toast({ wake: 'None of your Folk are asleep yet.', lull: 'No rival has low enough Glow for this yet.', doze: 'None of your Folk are awake.' }[t.k]);
  act({ ...a, tg: null });
}
function onInfo(e) {
  const x = e.target.closest('[data-x]')?.dataset; if (!x || !mine()) return;
  if (x.x === 'tip') { S.tips[x.t] = 1; save(); render(); }
  if (x.x === 'look') { const c = G.sel.type === 'hand' ? G.s.p[G.me].hand[G.sel.i] : find(G.sel.id).f.c; showCard(c, { moon: c.moon }); }
  if (x.x === 'cast') cast(); if (x.x === 'cancel') { G.pend = null; render(); } if (x.x === 'skip') act({ ...G.pend.a, tg: null });
}

// ---------- turns ----------
const line = (ev, i) => { const you = G.mode === 'ai' && i === 0, n = you ? 'You' : esc(G.names[i]), v = (a, b) => you ? a : b, e = ev[0];
  if (e.k === 'play') return `${n} ${v('play', 'plays')} ${e.c.name}${e.c.folk || e.c.fx.linger ? ' in the ' + E.PLACES[e.pl] : ''}.`;
  if (e.k === 'lull') return `${n} ${v('lull', 'lulls')} ${e.c.name}.`; if (e.k === 'rest') return `${n} ${v('rest', 'rests')} and ${v('draw', 'draws')} a card.`; return `${n} ${v('are', 'is')} done for the round.`; };
async function act(a) {
  const run = alive, i = G.s.cur, s = G.s; G.sel = G.pend = null; G.busy = true; s.ev = []; E.apply(s, a); const ev = s.ev; s.ev = null;
  G.say = line(ev, i); if (G.by !== i) G.recent = []; G.by = i; G.recent.push(G.say); if (G.lesson && i === 0) G.lesson.i++; G.log.push(G.say); if (s.over) saveGame(null); else store();
  const bell = ev.find(x => x.k === 'bell'), theirs = G.mode === 'ai' && i === 1;
  if (theirs && (ev[0].k === 'play' || ev[0].k === 'lull')) { info(); await announce(ev, s, bell); if (run !== alive) return; }
  render(bell ? bell.snap : s); await wait(theirs && ev[0].k !== 'play' && ev[0].k !== 'lull' ? 1500 : 500); if (run !== alive) return;
  if (bell) { await ring(s.hist.at(-1), s, ev); if (run !== alive) return; G.say = ''; render(); await wait(400); if (run !== alive) return; }
  G.busy = false; if (s.over) return finish();
  if (G.mode === 'pass' && s.cur !== G.me) { await cover(); if (run !== alive) return; }
  step(run);
}
async function step(run) {
  if (run !== alive || G.s.over) return; render();
  if (G.lesson && !await talk(run)) return;
  if (G.mode !== 'ai' || G.s.cur !== 1) return;
  await wait(500); if (run !== alive) return; const a = scripted() || G.think(G.s); if (a) act(a);
}
// The rival's move, in words, on screen until it's dismissed.
async function announce(ev, s, bell) {
  const e = ev[0], n = esc(them()), stop = ev.findIndex(x => x.k === 'bell'), did = [], H2 = e.k === 'play' ? `${n} plays ${e.c.name}` : `${n} lulls your ${e.c.name}`;
  if (e.k === 'play' && e.c.folk) did.push(`It adds ${e.c.w} Glow to the ${E.PLACES[e.pl]}.`); if (e.k === 'play' && e.c.fx.linger) did.push(`It stays in the ${E.PLACES[e.pl]} until the round ends.`);
  for (const x of ev.slice(1, stop < 0 ? undefined : stop)) { const own = x.i === 0, who = own ? 'Your' : `${n}’s`;
    if (x.k === 'sleep') did.push(`${who} ${x.c.name} falls asleep: Glow ${x.c.w} → ${x.c.d}.`); if (x.k === 'gone') did.push(`${who} ${x.c.name} was already asleep, so it’s gone.`); if (x.k === 'wake') did.push(`${who} ${x.c.name} wakes up: Glow ${x.c.d} → ${x.c.w}.`);
    if (x.k === 'draw') did.push(`${own ? 'You draw' : n + ' draws'} ${x.n === 1 ? 'a card' : x.n + ' cards'}.`); if (x.k === 'time') did.push(x.n > 0 ? `${own ? 'You lose' : n + ' loses'} ${hrs(x.n)}.` : `${own ? 'You get' : n + ' gets'} ${hrs(-x.n)} back.`); }
  const next = bell ? 'That ends the round.' : s.cur === 1 ? `${n} is still further behind on the dial, so they go again.` : 'Now it’s your turn.';
  const p = sheet(`<h2>${H2}</h2>${card(e.c, { size: 'big' })}<p>${did.join(' ')}</p><p class="meta">Cost ${hrs(e.k === 'lull' ? s.c.lullCost : e.c.h)}. ${next}</p><button class="go" data-v="ok">OK</button>`, { cls: 'mid cardview rival' });
  if (S.auto && !G.lesson) { const b = $('.rival [data-v]'); setTimeout(() => b.isConnected && b.click(), 3500); }
  await p;
}

// ---------- the lesson ----------
const now = () => G.lesson && L.STEPS[G.lesson.i];
const isTalk = q => q && !q.play && !q.lull && !q.done;
function scripted() {
  const a = G.lesson?.script.shift(); if (!a) return null;
  return a[0] === 'play' ? { k: 'play', i: G.s.p[1].hand.findIndex(c => c.id === a[1]), pl: a[2] } : { k: a[0] };
}
const el4 = at => at.startsWith('#card:') ? $(`.hc[data-cid="${at.slice(6)}"]`) : at.startsWith('#folk:') ? folkEl(at.slice(6)) : $(at);
const folkEl = id => { for (const i of [0, 1]) for (const pl of [0, 1]) for (const f of G.s.p[i].b[pl]) if (f.c.id === id) return $(`.folk[data-id="${f.id}"]`); return null; };
// Works through the "talk" steps that are due. Returns false if the player left.
async function talk(run) {
  while (isTalk(now()) && (!now().mine || G.s.cur === 0)) {
    G.busy = true; render(); await new Promise(r => { bubble(now(), now().say, el4(now().at), r); }); if (run !== alive) return false; G.lesson.i++; G.busy = false;
  }
  if (!now()) {
    clearCoach(); G.lesson = null; const first = !S.learned; S.learned = 1; if (first) S.coins += 50; save(); G.busy = true; render(); store();
    const v = await sheet(`<h2>That’s the whole game</h2><p>Win places by having more Glow when the round ends. Spend your hours well. Save Folk with a big Dreaming Glow for next round.</p>${first ? `<p class="earn">${icon.coin} +50 coins</p>` : ''}<button class="go" data-v="on">Finish this game</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
    if (run !== alive) return false; G.busy = false; if (v === 'home') { const ex = G.exit; leave(); ex('home'); return false; }
  }
  render(); return true;
}
function coach() { // the pointer for "do" steps, redrawn whenever the board is
  clearCoach(); if (!G.lesson || isTalk(now())) return; const q = now(); if (!q || !mine()) return; const second = !!G.sel;
  bubble(q, q.done ? q.say : q.say[+second], q.done ? $('#g-done') : q.play ? second ? $(`[data-drop="${q.pl}"]`) : el4('#card:' + q.play) : folkEl(q.lull[+second]));
}
const clearCoach = () => $$('.spot,.coach').forEach(x => x.remove());
function bubble(q, text, el, next) {
  clearCoach(); const g = $('.game'); if (!g || !el) { next?.(); return; }
  const r = el.getBoundingClientRect(), s = document.createElement('div'), b = document.createElement('div'), up = r.top + r.height / 2 > innerHeight / 2, pad = 5;
  s.className = 'spot' + (next ? ' block' : ''); s.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  b.className = 'coach'; b.setAttribute('role', 'status'); b.innerHTML = `<h3>${q.t}</h3><p>${text}</p>${next ? '<button class="go">Next</button>' : ''}`; b.style[up ? 'bottom' : 'top'] = `${up ? innerHeight - r.top + 16 : r.bottom + 16}px`;
  g.append(s, b); if (next) { $('button', b).onclick = () => { clearCoach(); next(); }; $('button', b).focus({ preventScroll: true }); }
}
function lessonTap(e) { // only the highlighted thing responds
  const q = now(), hit = e.target.closest('.folk'); if (!q) return true;
  if (q.play) return G.sel && (e.target.closest(`[data-drop="${q.pl}"]`) || e.target.closest(`.side.us[data-pl="${q.pl}"]`));
  return q.lull && hit && hit === folkEl(q.lull[+!!G.sel]);
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (G?.lesson && !G.busy) coach(); }, 150); });

async function cover() {
  G.hide = true; G.me = G.s.cur; G.sel = G.pend = null; const last = (G.recent || []).map(x => `<p>${x}</p>`).join(''); render(); store();
  await sheet(`<h2>${esc(G.names[G.me])}</h2>${last}<p>Pass the phone, then tap when you’re ready.</p><button class="go" data-v="ok">I’m ready</button>`, { cls: 'mid solid', dismiss: false }); G.hide = false; if (G) render();
}
async function ring(h, s, ev) {
  const me = G.me, op = other(me), late = h.won.filter(w => w === me).length;
  await sheet(`<svg viewBox="0 0 60 60" class="bell" aria-hidden="true"><path d="M30 6q17 0 17 22 0 12 7 18H6q7-6 7-18Q13 6 30 6z" fill="#ffd95a"/><path d="M36 7q11 4 11 21 0 12 7 18H40q4-22-4-39z" fill="#d99a2b"/><circle cx="30" cy="51" r="6" fill="#b5651d"/></svg><h2>The Bell rings</h2>
    <div class="res">${[0, 1].map(pl => { const w = h.won[pl]; return `<div class="p${pl}"><b>${E.PLACES[pl]}</b><span>${h.tot[pl][me]} to ${h.tot[pl][op]}</span><small>You, then ${esc(G.names[op])}</small><em>${w < 0 ? 'Tied: no lanterns' : `${w === me ? 'You win' : esc(G.names[op]) + ' wins'} ${h.v} ${icon.lantern}`}</em></div>`; }).join('')}</div>
    ${s.over ? '' : `<p>Everyone turns over, and you both draw 3.${late ? ` You stayed up late, so you start ${hrs(late)} in.` : ''}</p>`}<button class="go" data-v="ok">${s.over ? 'See the result' : `Start round ${s.bell + 1}`}</button>`, { cls: 'mid', dismiss: false });
}
async function finish() {
  const s = G.s, w = s.winner, pts = s.p.map(q => q.pts), tie = pts[0] === pts[1]; let coins = 0, h, sub;
  if (G.mode === 'ai') { const won = w === 0; coins = won ? LEVELS[G.level].coins : LOSS_COINS; reward(coins, won); h = won ? 'You win!' : w < 0 ? 'A perfect tie' : `${esc(G.names[1])} wins`; }
  else h = w < 0 ? 'A perfect tie' : `${esc(G.names[w])} wins!`;
  const v0 = G.mode === 'ai' ? 0 : Math.max(w, 0); sub = `${pts[v0]} lanterns to ${pts[other(v0)]}${tie && w >= 0 ? ', decided on Glow in the last round' : ''}.`;
  const v = await sheet(`<div class="face">${art({ fam: w === 0 || G.mode === 'pass' ? 'lamp' : 'sleep', folk: true, art: w === 0 || G.mode === 'pass' ? 'moth #f2d06b #d98a3d crown' : 'moon #f6eec2 #c9b26b' }, !(w === 0 || G.mode === 'pass'))}</div><h2>${h}</h2><p>${sub}</p>${coins ? `<p class="earn">${icon.coin} +${coins} coins</p>` : ''}<button class="go" data-v="again">Play again</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
  const ex = G.exit; leave(); ex(v);
}
async function menu() {
  if (G.lesson) { if (await sheet(`<h2>Leave the lesson?</h2><p>You can start it again from the home screen.</p><button class="go" data-v="n">Keep learning</button><button class="ghost" data-v="y">Leave</button>`, { cls: 'mid' }) === 'y') { const ex = G.exit; leave(); ex('home'); } return; }
  const v = await sheet(`<h2>Game menu</h2><button data-v="rules">How to play</button><button data-v="log">What happened so far</button><button data-v="auto">Rival’s cards: ${S.auto ? 'move on by themselves' : 'wait for my tap'}</button><button data-v="save">Save and go home</button><button data-v="quit">Give up this game</button><button class="ghost" data-v="x">Back to the game</button>`, { cls: 'mid' });
  if (!G) return; const ex = G.exit;
  if (v === 'auto') { S.auto = !S.auto; save(); toast(S.auto ? 'Rival’s cards will show for a few seconds.' : 'Rival’s cards will wait for your tap.'); }
  if (v === 'log') sheet(`<h2>So far</h2><ol class="log">${G.log.slice().reverse().map(x => `<li>${x}</li>`).join('') || '<li>Nothing yet.</li>'}</ol><button class="ghost" data-v="x">Close</button>`);
  if (v === 'rules') ex('rules-sheet'); if (v === 'save') { leave(); ex('home'); }
  if (v === 'quit' && await sheet(`<h2>Give up?</h2><p>This game won’t count and you won’t earn coins.</p><button class="go" data-v="y">Give up</button><button class="ghost" data-v="n">Keep playing</button>`, { cls: 'mid' }) === 'y') { saveGame(null); leave(); ex('home'); }
}
