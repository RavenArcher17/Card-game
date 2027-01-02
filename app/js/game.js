// The match screen, for 2 to 4 players. It never decides rules: it asks engine.js what is allowed and shows what happened.
import * as E from './engine.js';
import { LEVELS } from './ai.js';
import { CARD, MOTH } from './cards.js';
import { $, $$, card, back, sheet, toast, wait, hrs, icon, ruleHTML, showCard, badge, esc, label } from './ui.js';
import { art, preload } from './art.js';
import { S, save, saveGame, reward, LOSS_COINS } from './store.js';
import * as L from './lesson.js';

let G = null, alive = 0;
const root = () => $('#app'), COLORS = ['#ffd042', '#ff8fa8', '#66d6c6', '#bda4ff'], VERSION = 4;
const me = () => G.s.p[G.me], mine = () => G.s.cur === G.me && !G.busy && !G.s.over, myTurn = () => mine() && !G.s.raid && !G.s.chain && !G.s.deal && !G.s.ahead && !G.s.drop, dealing = () => mine() && !!(G.s.deal || G.s.ahead), dropping = () => mine() && !!G.s.drop, blocking = () => mine() && G.s.raid?.step === 'block', reacting = () => mine() && !G.s.chain && G.s.raid?.step === 'fight', answering = () => mine() && !!G.s.chain;
const store = () => G.lesson || saveGame({ v: VERSION, s: { ...G.s, ev: null }, mode: G.mode, level: G.level, names: G.names, me: G.me, log: G.log.slice(-80), since: G.since, kind: G.kind });
const N = i => i === G.me ? 'you' : esc(G.names[i]), Cap = s => s[0].toUpperCase() + s.slice(1), V = (i, v, vs = v + 's') => `${N(i)} ${i === G.me ? v : vs}`, own = i => i === G.me ? 'your' : `${esc(G.names[i])}’s`;
const find = id => { for (let i = 0; i < G.s.p.length; i++) { const f = G.s.p[i].team.find(f => f.id === id); if (f) return { i, f }; } return null; };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), foes = () => G.s.p.map((_, j) => j).filter(j => E.open(G.s, j));
const many = (n, one) => n === 1 ? (/^h/.test(one) ? 'an ' : 'a ') + one : `${n} ${one}s`;

/** decks: [{ dreamer, cards }] of cards; names: one each. mode: 'ai' (you are seat 0) or 'pass'. */
export function start({ decks, mode, level, names, kind }, exit) {
  const s = E.newGame(decks, Math.random, { first: (Math.random() * decks.length) | 0, ev: [] });
  open({ s, mode, level, names, kind, me: mode === 'pass' ? s.cur : 0, log: [], since: names.map(() => []), exit });
}
export function lesson(exit) { open({ s: L.setup(), mode: 'ai', level: 'easy', names: ['You', 'Dozy'], me: 0, log: [], since: [[], []], exit, lesson: { i: 0, script: L.RIVAL.slice() } }); }
export function resume(d, exit) { E.upgrade(d.s); open({ ...d, exit }); }
export const valid = d => { try { return d?.v === VERSION && d.s.p.length === d.names.length && !d.s.over && d.s.p.every(q => q.dr && Array.isArray(q.team) && Array.isArray(q.time)) && Array.isArray(d.log) && Array.isArray(d.since); } catch { return false; } };
function open(g) { G = { sel: null, tgt: null, def: null, busy: false, feed: [], news: null, hit: [], note: '', ...g }; const run = ++alive; if (G.mode === 'ai') G.think = LEVELS[G.level].make(Math.random); layout(); preload([MOTH, ...G.s.p.flatMap(q => [q.dr, ...q.hand, ...q.deck, ...q.team.map(f => f.c)])]); loop(run, true); }
export const leave = () => { alive++; G = null; root().innerHTML = ''; };

// ---------- drawing ----------
function layout() {
  root().innerHTML = `<div class="game n${G.s.p.length} ${G.lesson ? 'les' : ''}"><header><button class="sq" id="g-menu" aria-label="Game menu">${icon.menu}</button><button id="g-sky"></button></header><div id="table"></div><div class="tray"><div class="say-row"><div class="info" aria-live="polite"></div></div><div class="hand"></div></div></div>`;
  const g = $('.game'); $('#g-menu').onclick = menu; g.addEventListener('click', tap); G.eye = null;
  // hold a finger on any card, anywhere, to read it in full
  let t = 0, at = null, held = false; const stop = () => { clearTimeout(t); at = null; };
  g.addEventListener('pointerdown', e => { held = false; stop(); const k = e.target.closest('[data-c]'); if (!k || G?.lesson || e.target.closest('.veil')) return; at = [e.clientX, e.clientY]; t = setTimeout(() => { held = true; at = null; read(k); }, 430); });
  g.addEventListener('pointermove', e => at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 9 && stop()); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) g.addEventListener(k, stop);
  g.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true); g.addEventListener('contextmenu', e => e.preventDefault());
}
/** While you plan a raid: ids are the Folk you're holding, and to says who the others are already going for. */
const inRaid = id => G.sel?.k === 'raid' && (G.sel.ids.includes(id) || id in G.sel.to), going = () => G.sel?.k === 'raid' ? G.sel.ids.length + Object.keys(G.sel.to).length : 0;
const side = (i, f) => ({ c: f.c, z: f.z, g: E.glow(G.s, i, f), id: f.id });
/** What a card on the table is, so that holding it can show it in full. */
const tag = (c, z) => `data-c="${c.id}" ${z ? 'data-z="1"' : ''} ${c.moon ? 'data-m="1"' : ''}`;
const read = k => k.classList.contains('folk') && k.dataset.id && find(+k.dataset.id) ? look(+k.dataset.id) : showCard(k.dataset.c === MOTH.id ? MOTH : CARD[k.dataset.c], { moon: !!k.dataset.m, night: k.dataset.z ? true : k.classList.contains('hc') && G.s.night });
/** One Folk lying on the table with its rules showing. Little Moths are small tokens. x: { c, z, g } */
const face = (x, up = '') => x.c.token ? `<span class="tok ${x.z ? 'z' : ''}">${art(x.c, x.z)}${badge(x.z, x.g, up)}<span><b>${x.c.name}</b>Flutter</span></span>` : card(x.c, { size: 'tb', moon: x.c.moon, night: x.z, g: x.g, up });
const up = (x, f) => { const base = f.z ? f.c.d : f.c.w; return x.g > base ? 'up' : x.g < base ? 'dn' : ''; };
function tile(i, f, aims) {
  const x = side(i, f), was = (G.seen || {})[f.id], fresh = f.n && i === G.s.turn && !E.canRaid(G.s, i, f);
  const cls = [f.c.fam, f.c.token && 'token', f.z && 'z', !f.r && 'tired', was === undefined && 'new', was !== undefined && was !== f.z && 'flipd', G.hit.includes(f.id) && 'hit', (G.sel?.id === f.id || inRaid(f.id)) && 'sel', aims.ids.has(f.id) && 'aim', G.tgt?.id === f.id && 'tgt'].filter(Boolean).join(' ');
  return `<button class="folk ${cls}" data-id="${f.id}" ${tag(f.c, f.z)} aria-label="${esc(f.c.name)}, ${f.z ? 'asleep' : 'awake'}, Glow ${x.g}${E.isGuard(f) ? ', Guard' : ''}${f.r ? '' : ', tired'}">${face(x, up(x, f))}${G.sel?.k === 'raid' && f.id in G.sel.to && G.s.p.length > 2 ? `<em class="at" style="--c:${COLORS[G.sel.to[f.id]]}">${esc(G.names[G.sel.to[f.id]].split(' ')[0])}</em>` : f.r ? fresh ? '<em class="nw">New</em>' : '' : '<em>Tired</em>'}${f.up ? `<i class="bead">+${f.up}</i>` : ''}</button>`;
}
const pips = q => `<span class="pips" aria-label="${q.h} of ${q.time.length} hours left">${icon.hour}<b>${q.h}</b>/${Math.max(q.h, q.time.length)}</span>`;
/** How a player's cards are laid out: their Dreamer, Folk, tokens three to a space, and Alarms. Keepsakes have a row of their own underneath. */
const spaces = q => 1 + q.team.filter(f => !f.c.token).length + Math.ceil(q.team.filter(f => f.c.token).length / 3) + q.al.length;
/** The biggest cards that let everybody's place fit on the screen, but never too small to read. Then the table scrolls. */
function fit() {
  const T = $('#table'); if (!T || !G) return; const W = T.clientWidth - 24, H = T.clientHeight, P = G.s.p, tight = P.length > 2, top = Math.min(W / 3 - 4, 128), four = Math.min(W / 4 - 4.5, 104), shelf = q => q.keep.length ? four * 1.4 + 6 : q === me() ? 25 : 0, used = w => { const k = Math.floor((W + 6) / (w + 6)); return P.reduce((t, q) => t + (q.out ? tight ? 40 : 49 : (tight ? 43 : 54) + Math.ceil(spaces(q) / k) * (w * 1.4 + 5) + shelf(q)), tight ? 4 : 6); };
  let w = top; while (w > Math.min(four, 82) && used(w) > H) w -= 1; T.style.setProperty('--w', (used(w) > H ? four : w).toFixed(1) + 'px'); T.style.setProperty('--k', four.toFixed(1) + 'px');
}
/** A player's place at the table: name, lanterns, hand, hours and piles along the top, and their cards laid out below. */
function home(i, aims) {
  const q = G.s.p[i], my = i === G.me, name = my && G.mode === 'ai' ? 'You' : esc(G.names[i]), H = Math.max(q.h, q.time.length), aim = aims.homes.has(i), tgt = G.tgt && !G.tgt.id && G.tgt.i === i || G.sel?.k === 'raid' && Object.values(G.sel.to).includes(i), moths = q.team.filter(f => f.c.token), top = q.disc.at(-1), cls = `${aim ? 'aim' : ''} ${tgt ? 'tgt' : ''} ${G.hit.includes('h' + i) ? 'hit' : ''}`, tell = `${my ? 'You' : esc(G.names[i])}: ${q.L} lanterns, ${q.hand.length} cards, ${q.h} hours left`, pw = my && G.sel?.k === 'power';
  const groups = []; for (let k = 0; k < moths.length; k += 3) groups.push(`<div class="trio">${moths.slice(k, k + 3).map(f => tile(i, f, aims)).join('')}</div>`);
  const kept = (c, k) => `<button class="kept ${c.type}" data-keep="${i}-${k}" ${tag(c)} aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon })}</button>`, S = G.s.c.keep, shelf = q.keep.length || my ? `<div class="shelf ${q.keep.length ? '' : 'bare'}" aria-label="Keepsakes: ${q.keep.length} of ${S}">${q.keep.length ? '' : '<span>Keepsakes</span>'}${q.keep.map(kept).join('')}${'<i></i>'.repeat(Math.max(0, S - q.keep.length))}</div>` : '';
  return `<section class="house ${my ? 'mine' : ''} ${G.s.turn === i && !G.s.over ? 'turn' : ''} ${q.out ? 'out' : ''}" data-mat="${i}" style="--c:${COLORS[i]}"><div class="rail"><button class="plate ${cls}" data-seat="${i}" aria-label="${tell}"><b class="nm ${name.length > 9 ? 'lg' : ''}">${name}</b><span class="lt">${icon.lantern}<b>${q.L}</b></span>${my || q.out ? '' : `<span class="fanned">${'<i></i>'.repeat(Math.min(q.hand.length, 7))}<b>${q.hand.length}</b></span>`}</button>${q.out ? '<p>All their lanterns are out.</p>' : `<button class="hourz" data-pile="${i}-time" aria-label="${q.h} of ${q.time.length} hours left. See the Time cards"><span>${[...Array(Math.min(H, 7))].map((_, k, l) => `<i class="${k < Math.ceil(q.h * l.length / H) ? '' : 'off'}"></i>`).join('')}</span>${pips(q)}</button><span class="deck" aria-label="${q.dn} cards left in the deck"><i></i><b>${q.dn}</b></span><button class="disc" data-pile="${i}-disc" aria-label="Discards: ${q.disc.length}. See them">${top ? `<i>${art(top, false)}</i>` : '<i class="no"></i>'}<b>${q.disc.length}</b></button>`}</div>${q.out ? '' : `
    <div class="mat"><button class="who ${cls} ${pw ? 'sel' : ''} ${my && (!q.pw || q.h < q.dr.h) ? 'used' : ''}" data-home="${i}" ${my ? 'id="g-power"' : ''} ${tag(q.dr)} aria-label="${tell}. Dreamer: ${esc(label(q.dr))}">${card(q.dr, { size: 'tb', moon: q.dr.moon })}${!q.pw ? '<em>Used</em>' : my && G.want ? '<em class="nw">Next</em>' : ''}</button>${q.team.filter(f => !f.c.token).map(f => tile(i, f, aims)).join('')}${groups.join('')}${q.al.map((c, k) => kept(c, q.keep.length + k)).join('')}${q.team.length + q.al.length ? '' : `<p>${my ? 'Your Folk will lie here.' : 'Nobody home.'}</p>`}</div>${shelf}`}</section>`;
}
/** A pile of cards spread out to look through. */
async function pile(i, k) {
  i = +i; const q = G.s.p[i], cs = (k === 'time' ? q.time : q.disc).slice().reverse(), p = sheet(`<h2>${Cap(own(i))} ${k === 'time' ? 'Time cards' : 'discards'}</h2>${k === 'time' ? `<p>${q.h} of ${hrs(q.time.length)} left this turn.</p>` : ''}${cs.length ? `<div class="spread">${cs.map((c, n) => `<button data-n="${n}" aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon })}</button>`).join('')}</div>` : '<p>Nothing here yet.</p>'}<button class="ghost" data-v="x">Close</button>`, { cls: 'mid' });
  $('.spread')?.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) showCard(cs[b.dataset.n], { moon: cs[b.dataset.n].moon }); }); return p;
}
/** Who plays last before the sky turns. */
const lastUp = () => { const s = G.s, n = s.p.length; let i = s.starter; do i = (i + n - 1) % n; while (s.p[i].out); return i; };
/** What can be tapped as a target right now. */
function aims() {
  const o = { ids: new Set(), homes: new Set() }, x = G.sel; if (!x || !myTurn()) return o;
  if (x.k === 'raid') { if (x.ids.length) foes().forEach(j => o.homes.add(j)); }
  else if (x.k !== 'folk') { const c = x.k === 'card' ? me().hand[x.i] : me().dr; if (x.k === 'card' ? E.canPlay(G.s, c) : E.powerOk(G.s)) E.targets(G.s, c)?.list.forEach(y => y.id ? o.ids.add(y.id) : o.homes.add(y.i)); }
  return o;
}
const ASK = { beat: 'Tap who it beats.', flip: 'Tap a Folk to turn over.', bounce: 'Tap who goes back to hand.', tire: 'Tap who gets tired.', boost: 'Tap who gets it.', slip: 'Tap who slips.', drain: 'Tap a rival.', grow: 'Tap who grows.', beatTired: 'Tap who it beats.', nap: 'Tap a ready Folk to make it tired, or a tired one to make it ready.' };
/** The text and buttons under the board: { say, go: [text, action], set, look, all }. */
function choice() {
  const s = G.s, x = G.sel, q = me(), T = G.tgt; if (!x) return null;
  if (x.k === 'folk') { const f = q.team.find(f => f.id === x.id), nm = f.c.name; return { say: !f.r ? `<b>${nm} is tired.</b> It’ll be ready at the start of your next turn${E.isGuard(f) ? ', but Guards can always block' : ''}.` : !E.raidsLeft(q) ? `<b>${nm} is ready to block.</b> You’ve already raided this turn.` : `<b>${nm} is new here.</b> It can block, and it can raid from your next turn.`, look: f.c, f }; }
  if (x.k === 'raid') {
    const who = ids => { const F = ids.map(id => q.team.find(f => f.id === +id)); return `<b>${F.length === 1 ? F[0].c.name : `${F.length} Folk`}, ${F.reduce((t, f) => t + E.glow(s, G.me, f), 0)} Glow${F.length === 1 ? '' : ' in all'}</b>`; }, all = E.raiders(s).length > going(), many = foes().length > 1, ids = Object.keys(x.to), only = going() === 1 ? find(+(x.ids[0] ?? ids[0])).f.c : null;
    if (x.ids.length) return { say: `${who(x.ids)}, ready to raid. Tap more Folk to send together, then tap the rival they’ll raid.`, all, look: only };
    const J = [...new Set(Object.values(x.to))], part = j => { const F = ids.filter(id => x.to[id] === j), sum = F.reduce((t, id) => t + E.glow(s, G.me, q.team.find(f => f.id === +id)), 0), B = E.blockers(s, j).filter(b => F.some(id => E.canBlock(b, q.team.find(f => f.id === +id)))).length; return `${who(F)}${many ? ` at ${N(j)}` : ''}. ${many ? B ? `${B} can block.` : 'Nobody can block!' : B ? `${Cap(N(j))} has ${B} who can block.` : 'Nobody can block!'}${sum >= s.p[j].L ? ` Enough to put out every lantern${many ? '' : ' they have'}.` : ''}`; };
    return { say: `${J.map(part).join(' ')} ${E.raidsLeft(q) > 1 ? 'You can raid twice this turn.' : q.raided ? 'This is your second raid this turn.' : many && all ? 'Tap more Folk to send them to anyone you like.' : 'You can raid once a turn.'}`, go: ['Raid!', { k: 'raid', to: { ...x.to } }], all, look: only };
  }
  const pw = x.k === 'power', c = pw ? q.dr : q.hand[x.i], t = E.targets(s, c), text = ruleHTML(c) || `<i class="say">${c.say}</i>`, set = !pw && c.type !== 'time' && E.canSet(s) ? { k: 'set', i: x.i } : null;
  if (pw && !E.powerOk(s)) return { say: `${text} <b>${!q.pw ? 'Used. It’s back when your next turn starts.' : q.h < c.h ? `It costs ${hrs(c.h)}. You have ${q.h}.` : 'You can’t use this right now.'}</b>`, look: c };
  if (!pw && !E.canPlay(s, c)) return { say: `${text} <b>${c.type === 'time' ? 'You’ve already added an hour this turn.' : q.h < c.h ? `Costs ${hrs(c.h)}. You have ${q.h}.` : c.folk ? `You already have ${WORD[s.c.team]} Folk.` : c.type === 'keepsake' ? `You already have ${WORD[s.c.keep]} Keepsakes.` : s.hold !== null && c.a.night ? 'It has to stay day for now.' : 'There’s nobody to use it on.'}</b>`, set, look: c };
  const need = t?.list.length && !T;
  return { say: `${text}${need ? ` <b>${ASK[t.k]}</b>` : ''}`, go: need ? null : [c.type === 'time' ? 'Add hour' : `${pw ? 'Use' : 'Play'} · ${c.h}h`, pw ? { k: 'power', tg: T } : { k: 'play', i: x.i, tg: T }], set, look: c };
}
function hint() {
  const s = G.s, q = me(), nt = G.note ? `<span class="note">${G.note}</span>` : ''; if (s.over) return ''; if (s.cur !== G.me || G.busy) return G.mode === 'pass' ? nt : s.cur === G.me ? nt : `${Cap(N(s.cur))} is thinking…${!G.lesson && !G.want && E.powerOk(s, G.me) ? ' Tap your Dreamer to step in.' : ''}`;
  const time = !q.set && q.hand.some(c => c.type === 'time'), can = q.hand.some(c => c.type !== 'time' && E.canPlay(s, c)), go = E.raidsLeft(q) && E.raiders(s).length;
  const over = q.hand.length - E.limit(s, G.me);
  return `${nt}<b>Your turn.</b> ${over > 0 ? `You have ${q.hand.length} cards, so you’ll discard ${over} when your turn ends. ` : ''}${time ? 'Play a Time card first, to have more hours to spend.' : can && go ? 'Play cards, or tap your Folk to raid.' : can ? 'You can still play a card.' : go ? 'Tap your Folk to send them raiding.' : 'Nothing left to do? End your turn.'}`;
}
function render() {
  if (!G) return; const s = G.s, a = aims(), q = me(), n = s.p.length;
  if (!G.lesson && !G.sel && !G.def) q.hand.sort((x, y) => (x.type === 'time') - (y.type === 'time') || x.h - y.h || (x.id < y.id ? -1 : 1)); // hours last, then by cost
  $('.game').classList.toggle('my', myTurn()); $('.game').classList.toggle('night', s.night); const T = $('#table'), y = T.scrollTop, hx = $('.hand').scrollLeft;
  const last = lastUp(); $('#g-sky').innerHTML = `${s.night ? icon.moon : icon.sun}<b>${s.night ? 'Night' : 'Day'}</b><span>${s.hold !== null && !s.p[s.hold].out ? `Until ${own(s.hold)} next turn` : `${s.night ? 'Day breaks' : 'Night falls'} after ${last === G.me ? 'your turn' : esc(G.names[last])}`}</span>`;
  T.innerHTML = [...Array(n - 1)].map((_, k) => home((G.me + 1 + k) % n, a)).join('') + home(G.me, a); fit(); T.scrollTop = y;
  const seat = s.raid && !s.over ? s.raid.i : s.turn; if (G.eye !== seat + '-' + G.me) { G.eye = seat + '-' + G.me; const m = $(`[data-mat="${seat}"]`); if (m) T.scrollTo({ top: m.offsetTop - (T.clientHeight - m.offsetHeight) / 2, behavior: y || seat !== G.me ? 'smooth' : 'auto' }); } // look at whoever is playing
  G.seen = {}; s.p.forEach(p => p.team.forEach(f => G.seen[f.id] = f.z));
  const o = dropping() ? G.out ||= [] : [], left = s.drop - o.length, ch = myTurn() ? choice() : null, on = (id, fn) => { const b = $(id); if (b) b.onclick = e => { e.stopPropagation(); fn(e); }; };
  $('.info').innerHTML = dropping() ? `<p>You can keep ${WORD[E.limit(s, G.me)] || E.limit(s, G.me)} cards when your turn ends. <b>${left ? `Tap ${cardsN(left)}${o.length ? ' more' : ''} to discard.`.replace(/(cards?) more/, 'more $1') : 'Ready to discard.'}</b></p><div class="acts"><button class="go" id="h-drop" ${left ? 'disabled' : ''}>Discard</button></div>` : `${ch ? `<p>${ch.say}</p>` : `<p class="tip">${hint()}</p>`}<div class="acts">${ch?.go ? `<button class="go" id="g-go">${ch.go[0]}</button>` : ''}${ch?.set ? '<button id="g-set">Use as hour</button>' : ''}${ch?.all ? '<button id="g-all">Send everyone</button>' : ''}${ch?.look && !ch.go ? '<button id="g-look">See card</button>' : ''}<button id="g-end" ${myTurn() ? '' : 'disabled'} ${ch ? 'hidden' : ''}>End turn</button></div>`;
  on('#g-go', e => lessonTap(e) && act(ch.go[1])); on('#g-set', () => G.lesson || act(ch.set)); on('#g-look', () => G.lesson || showCard(ch.look, { moon: ch.look.moon, night: s.night })); on('#g-all', () => { if (G.lesson) return; const to = G.sel?.to || {}; G.sel = { k: 'raid', ids: E.raiders(s).map(f => f.id).filter(id => !(id in to)), to }; aimAuto(); render(); });
  $('.hand').innerHTML = q.hand.map((c, i) => G.hide ? `<div class="hc">${back()}</div>` : `<button class="hc ${dull(c) ? 'hrc' : ''} ${G.sel?.k === 'card' && G.sel.i === i ? 'sel' : ''} ${myTurn() && !E.canPlay(s, c) ? 'cant' : ''} ${o.includes(i) ? 'gone' : ''}" ${dropping() ? `aria-pressed="${o.includes(i)}"` : ''} data-i="${i}" data-cid="${c.id}" ${tag(c)} aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon, night: s.night })}${o.includes(i) ? '<em>Discard</em>' : ''}</button>`).join('') || '<p>No cards in hand.</p>'; $('.hand').scrollLeft = hx;
  panel(); news(); if (G.lesson && !G.busy) coach();
}

// ---------- raids: who meets whom ----------
const out = x => x.down ? '<em>Beaten</em>' : '';
/** One column for each raider: the raider, what happens, and whoever blocks it. on: the raider being answered, if you're choosing. */
const lanes = (X, on) => { const T = on === undefined ? 'span' : 'button', one = (x, k) => `<${T} class="folk ${x.c.fam} ${x.z ? 'z' : ''}" data-${k}="${x.id}" ${tag(x.c, x.z)} aria-label="${esc(x.c.name)}, Glow ${x.g}">${face(x)}${out(x)}</${T}>`;
  return `<div class="lanes ${X.length > 3 ? 'l4' : ''}">${X.map(({ a, b, down, dmg, held, j }) => `<div class="lane ${on === a.id ? 'on' : ''}" style="--b:${Math.max(1, b.length)}">${X.some(x => x.j !== j) ? `<i class="whom" style="--c:${COLORS[j]}">${j === G.me ? 'You' : esc(G.names[j].split(' ')[0])}</i>` : ''}${one({ ...a, down }, 'lane')}<b class="vs">${dmg ? `−${dmg}${icon.lantern}` : held ? 'Held off' : down ? b.some(x => x.down) ? 'Both beaten' : 'Stopped' : b.some(x => x.down) ? 'Wins' : 'Blocked'}</b>${b.length ? `<div class="bs">${b.map(x => one(x, 'un')).join('')}</div>` : `<${T} class="gapp" data-lane="${a.id}">${held ? '' : on === a.id ? 'Tap a blocker' : 'No blocker'}</${T}>`}</div>`).join('')}</div>`; };
const now3 = s => E.lanes(s).map(x => ({ j: x.j, a: { c: x.f.c, z: x.f.z, g: x.g, id: x.f.id }, b: x.B.map((f, k) => ({ c: f.c, z: f.z, g: x.v[k], id: f.id, down: x.beaten.includes(k) })), down: x.down, dmg: x.dmg, held: s.raid.step === 'fight' && !x.B.length && !x.dmg }));
function panel() { // you're being raided, or you could play a Surprise
  const was = $('.defend'); was?.remove(); if (!blocking() && !reacting() && !answering() && !dealing()) { if (!G.s.raid) G.def = null; return; }
  if (dealing()) return dealPanel(!!was);
  const s = G.s, i = s.chain ? waiting(s).i : s.raid.i, j = G.me, d = document.createElement('div'); d.className = 'defend' + (was ? '' : ' fresh') + (s.night ? ' night' : ''); d.style.setProperty('--c', COLORS[i]);
  d.innerHTML = answering() ? answerHTML(s) : blocking() ? blockHTML(s, i, j) : reactHTML(s, i); $('.game').append(d); const on = $('.lane.on', d); if (on) on.parentElement.scrollLeft = on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2;
}
const NTH = ['first', 'second', 'third', 'fourth'], WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], cardsN = n => `${WORD[n] || n} card${n === 1 ? '' : 's'}`;
/** Before the game starts: your whole hand laid out, to keep or to swap. */
function dealPanel(was) {
  const s = G.s, q = me(), n = q.hand.length, T = q.hand.filter(c => c.type === 'time').length, z = (G.me - s.starter + s.p.length) % s.p.length, can = E.canSwap(s), d = document.createElement('div');
  d.className = 'defend' + (was ? '' : ' fresh'); d.style.setProperty('--c', COLORS[G.me]);
  if (s.ahead) { const o = E.early(s), D = G.def ||= {}; D.pick ??= o.find(i => dull(q.hand[i])) ?? o[0];
    d.innerHTML = `<div class="dt"><h3>Start an hour ahead?</h3><p>You go ${NTH[z]}, so you can start with one Time card from your hand already in play. You can still add an hour on your turn.</p></div>
      <div class="fanout">${q.hand.map((c, i) => `<button data-h="${i}" data-cid="${c.id}" class="${D.pick === i ? 'sel' : o.includes(i) ? '' : 'dimd'}" ${tag(c)} ${o.includes(i) ? `aria-pressed="${D.pick === i}"` : ''} aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon })}</button>`).join('')}</div>
      <div class="two"><button id="h-skip">Keep it in hand</button><button class="go" id="h-early">Start with ${q.hand[D.pick].name}</button></div>`; return void $('.game').append(d); }
  d.innerHTML = `<div class="dt"><h3>${n === s.c.hand ? 'Your first hand' : 'Your new hand'}</h3><p>You go ${NTH[z]}. ${s.c.duo ? z ? 'You can start with one Time card from your hand already in play. Nobody draws cards on their first turn.' : 'Nobody draws cards on their first turn.' : ''}</p></div>
    <div class="fanout">${q.hand.map(c => `<button data-h data-cid="${c.id}" ${tag(c)} aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon })}</button>`).join('')}</div>
    <p class="tally">${T ? `${Cap(WORD[T])} Time card${T === 1 ? '' : 's'}` : 'No Time cards'}. ${can ? 'Don’t like this hand? Shuffle it back in and draw one card fewer.' : 'This is the smallest hand you can have.'}</p>
    <div class="two">${can ? `<button id="h-swap">New hand of ${WORD[n - 1]}</button>` : ''}<button class="go" id="h-keep" ${can ? '' : 'style="grid-column:1/-1"'}>Keep this hand</button></div>`;
  $('.game').append(d);
}
function dealTap(e) { const hit = x => e.target.closest(x), k = hit('[data-h]'); if (hit('#h-keep')) act({ k: 'keep' }); else if (hit('#h-swap')) act({ k: 'swap' }); else if (hit('#h-skip')) act({ k: 'skip' }); else if (hit('#h-early')) act({ k: 'early', i: G.def.pick }); else if (k && G.s.ahead && E.early(G.s).includes(+k.dataset.h)) { G.def.pick = +k.dataset.h; render(); } else if (k) read(k); }
/** Your turn is ending with too many cards: tap the ones to discard, with the table still in view. */
function dropTap(e) {
  const h = e.target.closest('.hc'), o = G.out ||= [], k = e.target.closest('#table [data-c]');
  if (e.target.closest('#h-drop')) return o.length === G.s.drop && act(o.slice().sort((a, b) => b - a).map(i => ({ k: 'drop', i }))); // from the back, so the places of the others don't move
  if (k) return read(k); if (!h) return; const i = +h.dataset.i; if (o.includes(i)) o.splice(o.indexOf(i), 1); else { if (o.length === G.s.drop) o.shift(); o.push(i); } render();
}
const total = (X, j, s = G.s) => Math.min(s.p[j].L, X.filter(x => x.j === j).reduce((t, x) => t + x.dmg, 0));
const harm = (X, j, s = G.s) => { const n = total(X, j, s), v = V(j, 'lose', 'loses'); return !n ? 'No lanterns are lost.' : n >= s.p[j].L ? `${Cap(V(j, 'lose', 'loses'))} every lantern${j === G.me ? '!' : '.'}` : `${Cap(v)} ${many(n, 'lantern')}, leaving ${s.p[j].L - n}.`; };
function blockHTML(s, i, j) {
  const D = G.def ||= { b: E.autoBlock(s, -5) }, can = E.blockers(s), ids = E.aimed(s, j).map(f => f.id), rest = s.raid.b; if (!G.def.init) { D.init = 1; for (const k in D.b) if (!E.isGuard(can.find(f => f.id === +k))) delete D.b[k]; }
  const taken = Object.values(D.b); D.on ??= ids.find(x => !taken.includes(x)) ?? ids[0]; s.raid.b = { ...rest, ...D.b }; const X = now3(s).filter(x => x.j === j); s.raid.b = rest; const bad = E.blockIssue(s, D.b), R = s.p[i].team.find(f => f.id === D.on);
  if (D.pick === 'dr') { const { c, t, need, html } = surprises(s, D); return `<div class="dt"><h3>${c.name}</h3><p>${ruleHTML(c)} Then you’ll choose who blocks.</p></div>${lanes(X)}<p class="tally">${need ? ASK[t.k] : picked(s, c, D.tg)}</p>${html('')}`; }
  return `<div class="dt"><h3>${esc(G.names[i])} raids you!</h3><p>${!can.length ? 'You have nobody who can block.' : `${ids.length > 1 ? 'Tap a raider, then tap who blocks it. ' : 'Tap who blocks. '}Two can block together.`}${s.raid.js.length > 1 ? ` ${Cap(list(s.raid.js.filter(x => x !== j).map(N)))} ${s.raid.js.length > 2 ? 'are' : 'is'} being raided too.` : ''}</p></div>${lanes(X, can.length ? D.on : undefined)}<p class="tally ${bad ? 'bad' : ''}">${bad || harm(X, j)}</p>
    ${can.length ? '<h4>Your Folk who can block</h4>' : ''}<div class="team">${can.map(f => { const x = side(j, f), on = D.b[f.id]; return `<button class="folk ${f.c.fam} ${f.z ? 'z' : ''} ${on ? 'used' : ''} ${!on && !E.canBlock(f, R) ? 'cannot' : ''}" data-bl="${f.id}" ${tag(f.c, f.z)} aria-label="${esc(f.c.name)}, Glow ${x.g}${on ? ', blocking' : ''}">${face(x, up(x, f))}${on ? '<em>Blocking</em>' : ''}</button>`; }).join('')}</div>${!G.lesson && E.powerOk(s) ? `<button id="b-dr">Use ${me().dr.name} first · ${me().dr.h}h</button>` : ''}
    <div class="two">${can.length ? '<button id="b-auto">Choose for me</button>' : ''}<button class="go" id="b-done" ${can.length ? '' : 'style="grid-column:1/-1"'} ${bad ? 'disabled' : ''}>${taken.length ? 'Block' : 'Let them in'}</button></div>`;
}
/** What you've picked in a panel, as an action. 'dr' is your Dreamer. */
/** Who a Dreamer's power is aimed at, before blocks. */
const picked = (s, c, tg) => { if (!tg) return ''; const f = tg.id && s.p[tg.i].team.find(f => f.id === tg.id), n = f ? `${tg.i === G.me ? 'your' : esc(G.names[tg.i]) + '’s'} ${f.c.name}` : tg.i === G.me ? 'you' : esc(G.names[tg.i]); return f && c.a.nap ? `With this: ${Cap(n)} ${f.r ? 'gets tired.' : 'won’t be tired any more.'}` : `On ${n}.`; };
const using = D => D.pick === 'dr' ? { k: 'power', tg: D.tg || null } : { k: 'play', i: D.pick, tg: D.tg || null };
/** The Surprises you could play now and your Dreamer, or whoever you could use the one you've picked on. */
function surprises(s, D) {
  const q = me(), dr = !G.lesson && E.powerOk(s), c = D.pick === 'dr' ? q.dr : D.pick !== undefined ? q.hand[D.pick] : null, t = c && E.targets(s, c), need = !!(t?.list.length && !D.tg), H = q.hand.map((c, k) => ({ c, k })).filter(x => x.c.now && E.canPlay(s, x.c)), what = [H.length && 'a Surprise', dr && 'your Dreamer'].filter(Boolean).join(' or '); if (dr) H.push({ c: q.dr, k: 'dr' });
  const html = pass => `${need ? `<div class="team">${t.list.map(({ i: o, id }) => { if (!id) return `<button data-th="${o}" style="border-color:${COLORS[o]}">${esc(G.names[o])} ${icon.lantern}${s.p[o].L}</button>`; const f = find(id).f; return `<button class="folk ${f.c.fam} ${f.z ? 'z' : ''}" data-tg="${id}" ${tag(f.c, f.z)} style="--o:${COLORS[o]}" aria-label="${esc(own(o))} ${esc(f.c.name)}">${face(side(o, f))}<em class="nw">${o === G.me ? 'Yours' : esc(G.names[o].split(' ')[0])}${f.r ? '' : ', tired'}</em></button>`; }).join('')}</div>` : `<h4>You have ${hrs(q.h)} left</h4><div class="surs">${H.map(({ c, k }) => `<button class="${D.pick === k ? 'sel' : ''}" data-sur="${k}" data-sid="${c.id}" ${tag(c)} aria-label="${esc(label(c))}">${card(c, { size: 'tb', moon: c.moon, night: s.night })}</button>`).join('')}</div>`}
    <div class="two">${c ? `<button id="s-back">Back</button><button class="go" id="s-go" ${need ? 'disabled' : ''}>${D.pick === 'dr' ? 'Use' : 'Play'} · ${c.h}h</button>` : `<button class="go" id="s-pass" style="grid-column:1/-1">${pass}</button>`}</div>`;
  return { c, t, need, html, what };
}
function reactHTML(s, i) { // the fight is about to happen
  const D = G.def ||= {}, { c, t, need, html, what } = surprises(s, D), js = s.raid.js; let X = now3(s), sky = s.night, by = s;
  if (c && !need) { const z = E.clone(s); E.apply(z, { ...using(D), hold: true }); if (z.raid) { X = now3(z); sky = z.night; by = z; } }
  return `<div class="dt"><h3>${c ? c.name : `${i === G.me ? 'You raid' : esc(G.names[i]) + ' raids'} ${list(js.map(N))}`}</h3><p>${c ? ruleHTML(c) : `Use ${what} before they fight?`}</p></div>${lanes(X)}<p class="tally">${c && !need ? sky === s.night ? 'With this: ' : sky ? 'It’ll be night. ' : 'It’ll be day. ' : ''}${need ? ASK[t.k] : js.filter(j => js.length < 2 || total(X, j, by)).map(j => harm(X, j, by)).join(' ') || 'No lanterns are lost.'}</p>${html('Let them fight')}`;
}
/** The card you're being asked to answer: the newest one you still can. */
const waiting = s => s.chain.findLast(x => x.ask.includes(G.me)) || s.chain.at(-1);
const SHOWN = ['happens', 'sky', 'gone', 'bounce', 'tire', 'tireAll', 'nap', 'rewind', 'flip', 'saved', 'fizzle', 'boost', 'boostAll', 'shrinkAll', 'grow', 'growAll', 'out', 'hold'];
/** What would happen if nobody did anything else. Only what everybody could work out: never what's in a hand or a deck. */
function foretell(s, a) { const z = E.clone(s); z.ev = []; E.apply(z, { ...a, hold: true }); return { z, down: z.ev.some(x => x.k === 'gone'), say: story(z.ev.filter(x => SHOWN.includes(x.k))).flatMap(e => e.lines).filter(Boolean).join(' ') || 'Nobody is beaten.' }; }
function answerHTML(s) { // somebody has played a card that touches you, and it hasn't happened yet
  const D = G.def ||= {}, x = waiting(s), { c, t, need, html, what } = surprises(s, D), who = f => f && `on ${own(f.i)} ${f.f.c.name}`, F = need ? null : foretell(s, c ? using(D) : { k: 'pass' }), say = V(x.i, x.pw ? 'use' : 'play'), safe = F && c && !F.down && F.say !== 'Nobody is beaten.' && foretell(s, { k: 'pass' }).down ? ' Nobody is beaten.' : '';
  return `<div class="dt"><h3>${c ? c.name : `${Cap(say)} ${x.pw && x.c.name === G.names[x.i] ? 'their power' : x.c.name}`}</h3><p>${c ? ruleHTML(c) : `${x.tg?.id ? `${Cap(who(find(x.tg.id)))}. ` : ''}${s.chain.length > 1 ? `These will happen from left to right. Add ${what} in front?` : `Answer with ${what}? Yours will happen first.`}`}</p></div>
    <div class="ncards wait">${s.chain.slice().reverse().map(y => `<button ${tag(y.c)} aria-label="${esc(label(y.c))}">${card(y.c, { size: 'tb', moon: y.c.moon, night: s.night })}${s.chain.length > 1 ? `<em>${y.i === G.me ? 'You' : esc(G.names[y.i].split(' ')[0])}</em>` : ''}</button>`).join('')}</div>${F?.z.raid ? lanes(now3(F.z)) : ''}<p class="tally">${need ? ASK[t.k] : `${c ? 'With this: ' : 'If you let it: '}${F.say}${safe}`}</p>${html('Let it happen')}`;
}
function panelTap(e) {
  if (!lessonTap(e)) return; const D = G.def, s = G.s, q = k => e.target.closest(`[data-${k}]`)?.dataset[k], hit = x => e.target.closest(x);
  if (hit('#b-dr')) { D.pick = 'dr'; D.tg = null; return render(); }
  if (reacting() || answering() || D.pick === 'dr') { const k = q('sur'), tg = q('tg'), th = q('th'), w = hit('.wait [data-c]'); if (w) return read(w); if (hit('#s-pass')) return act({ k: 'pass' }); if (hit('#s-go')) return act(using(D)); if (hit('#s-back')) { if (D.tg) D.tg = null; else D.pick = undefined; } else if (k !== undefined) { const n = k === 'dr' ? k : +k; D.pick = D.pick === n ? undefined : n; D.tg = null; } else if (tg) D.tg = { i: find(+tg).i, id: +tg }; else if (th) D.tg = { i: +th }; else return; return render(); }
  const un = q('un'), lane = q('lane'), bl = q('bl');
  if (hit('#b-done')) return E.blockIssue(s, D.b) || act({ k: 'block', b: D.b });
  if (hit('#b-auto')) D.b = E.autoBlock(s); else if (un) { D.on = D.b[un]; delete D.b[un]; } else if (lane) D.on = +lane;
  else if (bl) { const f = me().team.find(f => f.id === +bl), R = s.p[s.raid.i].team.find(f => f.id === D.on); if (D.b[bl] === D.on) delete D.b[bl]; else if (!E.canBlock(f, R)) return toast(`${R.c.name} has Flutter. Only Guards and other Folk with Flutter can block it.`); else { D.b[bl] = D.on; const nx = E.aimed(s, G.me).map(f => f.id).find(x => !Object.values(D.b).includes(x)); if (nx) D.on = nx; } }
  else return; render();
}
const aimAuto = () => { const o = foes(); if (o.length === 1) { for (const id of G.sel.ids) G.sel.to[id] = o[0]; G.sel.ids = []; } }; // only one rival left: no need to ask

// ---------- input ----------
function tap(e) {
  if (!G || e.target.closest('#g-menu,.news,.coach,.veil,.dusk')) return; if (e.target.closest('#g-sky')) return G.lesson || about(); if (blocking() || reacting() || answering()) return panelTap(e); if (dealing()) return dealTap(e); if (dropping() && !e.target.closest('[data-pile]')) return dropTap(e); const pl = e.target.closest('[data-pile]'); if (pl && !G.lesson && !G.hide) return pile(...pl.dataset.pile.split('-'));
  if (!myTurn()) { if (G.mode === 'ai' && !G.lesson && e.target.closest('#g-power') && G.s.turn !== G.me && !G.s.deal && !G.s.ahead && me().pw && me().h >= me().dr.h) { G.want = !G.want; toast(G.want ? `${me().dr.name} will step in next.` : `${me().dr.name} will wait.`); return render(); } const k = e.target.closest('[data-c]'), w = e.target.closest('[data-seat]'); if (!G.lesson && !G.hide) { if (k) read(k); else if (w) who(+w.dataset.seat); } return; }
  if (!lessonTap(e)) return;
  const h = e.target.closest('.hc'), f = e.target.closest('.folk'), w = e.target.closest('.who,.plate'), kp = e.target.closest('[data-keep]'), a = aims();
  if (e.target.closest('#g-end')) return act({ k: 'end' });
  if (e.target.closest('#g-power')) { G.sel = G.sel?.k === 'power' ? null : { k: 'power' }; G.tgt = null; return render(); }
  if (kp) { const [i, k] = kp.dataset.keep.split('-'), q = G.s.p[i]; const c = [...q.keep, ...q.al][k]; return showCard(c, { moon: c.moon }); }
  if (h) { const i = +h.dataset.i; G.sel = G.sel?.k === 'card' && G.sel.i === i ? null : { k: 'card', i }; G.tgt = null; return render(); }
  if (f) { const id = +f.dataset.id, o = find(id);
    if (a.ids.has(id)) { G.tgt = G.tgt?.id === id ? null : { i: o.i, id }; return render(); }
    if (o.i === G.me && E.raidsLeft(me()) && E.canRaid(G.s, G.me, o.f)) { const x = G.sel?.k === 'raid' ? G.sel : { k: 'raid', ids: [], to: {} }; G.tgt = null;
      if (id in x.to) { delete x.to[id]; if (foes().length > 1) x.ids.push(id); } else if (x.ids.includes(id)) x.ids = x.ids.filter(y => y !== id); else x.ids.push(id); // tap again to send them somewhere else, and once more to keep them home
      G.sel = x; if (going()) aimAuto(); else G.sel = null; return render(); }
    if (o.i === G.me) { G.sel = G.sel?.id === id ? null : { k: 'folk', id }; G.tgt = null; return render(); }
    if (G.sel?.k === 'card' && a.ids.size) return toast('This card can’t be used on that one.'); return look(id); }
  if (w) { const i = +(w.dataset.home ?? w.dataset.seat); if (a.homes.has(i) && G.sel.k === 'raid') { for (const id of G.sel.ids) G.sel.to[id] = i; G.sel.ids = []; return render(); } if (a.homes.has(i)) { G.tgt = G.tgt && !G.tgt.id && G.tgt.i === i ? null : { i }; return render(); } return who(i); }
  if (G.sel && !e.target.closest('.info')) { G.sel = G.tgt = null; render(); }
}
const look = id => { const { i, f } = find(id); return showCard(f.c, { moon: f.c.moon, night: f.z, note: `${Cap(own(i))} Folk, ${f.z ? 'asleep' : 'awake'}, Glow ${E.glow(G.s, i, f)}` }); };
/** Somebody uses their Dreamer while it's another player's turn: who on? Returns the action, or null if they change their mind. */
async function stepIn(i) {
  const s = G.s, q = s.p[i], c = q.dr, t = E.targets(s, c, i), T = t?.list || [], v = await sheet(`<h2>${i === G.me ? '' : `${esc(G.names[i])}: `}${c.name}</h2><p>${ruleHTML(c)}</p><p>It costs ${hrs(c.h)}, and ${i === G.me ? 'you have' : `${esc(G.names[i])} has`} ${q.h} left. It comes back when ${own(i)} next turn starts.${t ? ` <b>${ASK[t.k]}</b>` : ''}</p>${t ? `<div class="spread into">${T.map((x, n) => { const f = x.id && find(x.id).f; return `<button data-v="${n}" aria-label="${esc(`${Cap(own(x.i))} ${f ? f.c.name : 'lanterns'}`)}">${f ? face(side(x.i, f)) : ''}<small style="--c:${COLORS[x.i]}">${x.i === G.me ? 'Yours' : esc(G.names[x.i].split(' ')[0])}${f ? f.r ? '' : ', tired' : ` ${icon.lantern}${s.p[x.i].L}`}</small></button>`; }).join('')}</div>` : `<button class="go" data-v="0">Use it now</button>`}<button class="ghost" data-v="x">Not now</button>`, { cls: 'mid' });
  return v === null || v === 'x' ? null : { k: 'power', i, tg: t ? T[v] : null };
}
const who = async i => { const q = G.s.p[i], can = G.mode === 'pass' && i !== G.me && myTurn() && E.powerOk(G.s, i), v = await showCard(q.dr, { more: can ? `<button class="go" data-v="use">${esc(G.names[i])} uses it now · ${q.dr.h}h</button>` : '', moon: q.dr.moon, note: `${Cap(own(i))} Dreamer. ${q.L} lanterns, ${q.hand.length} cards in hand, ${hrs(q.time.length)} a turn, ${q.dn} cards left in the deck. They can keep ${E.limit(G.s, i)} cards when their turn ends`.replace(/They/, i === G.me ? 'You' : 'They').replace(/their/, i === G.me ? 'your' : 'their') }); if (v === 'use') { const a = await stepIn(i); if (a && G) act(a); } return v; };
const about = () => sheet(`<h2>${G.s.night ? 'It’s night' : 'It’s day'}</h2><p>Every Folk has two sides. By day the <b>sun</b> side is up. When night falls, everyone turns over to their <b>moon</b> side.</p><p>It changes once everybody has had a turn. Some cards change it sooner, or turn one Folk over by itself.</p>${G.s.hold !== null ? `<p><b>Endless Afternoon:</b> it stays day until ${own(G.s.hold)} next turn.</p>` : ''}${G.s.p.some(q => q.al.length) ? `<h3>Alarms</h3><ul class="log">${G.s.p.flatMap((q, i) => q.al.map(c => `<li><b>${c.name}</b> (${own(i)}). ${ruleHTML(c)}</li>`)).join('')}</ul>` : ''}<button class="go" data-v="x">OK</button>`, { cls: 'mid' });

// ---------- telling the story ----------
const dull = c => c.type === 'time' && !Object.keys(c.a).length; // a plain hour, not worth stopping for
/** Turns engine events into entries: { h: headline, c: card, lines, lanes, quiet }. */
function story(ev) {
  const outp = []; let cur = null, inSky = false, raid = {}; const open = x => { cur = { h: '', c: null, lines: [], ...x }; outp.push(cur); return cur; }, say = t => (cur || open(raid)).lines.push(t);
  const sum = (x, words) => { const e = cur || open(raid), T = e.sums ||= {}, m = T[x.k + x.i] ||= { n: 0, at: e.lines.push('') - 1 }; m.n += x.n; e.lines[m.at] = words(m.n); }; // the same thing several times over is one line with the total
  for (const x of ev) { const i = x.i, nm = x.c?.name;
    if (x.k === 'play') { inSky = false; open({ i, h: `${Cap(x.n ? V(i, 'answer') + ' with' : V(i, 'play'))} ${nm}`, c: x.c, quiet: dull(x.c) }); if (dull(x.c)) cur.c = null; if (x.c.type === 'alarm') say(`It goes off at the next ${x.c.at === 'night' ? 'Nightfall' : 'Daybreak'}.`); }
    else if (x.k === 'set') open({ i, h: `${Cap(V(i, 'put'))} a card down as an hour`, quiet: true }).lines.push('That hour starts to count next turn.');
    else if (x.k === 'power') { inSky = false; open({ i, h: x.n ? `${Cap(V(i, 'answer'))} with ${nm === G.names[i] ? 'their power' : nm}` : i === G.me ? `You use ${nm}` : `${Cap(N(i))} uses ${nm === G.names[i] ? 'their power' : nm}`, c: x.c }); }
    else if (x.k === 'happens') { inSky = false; if (!(cur?.c?.id === x.c.id && cur.i === i)) open({ i, h: `Then ${own(i)} ${nm} happens`, late: x.c.id }); } // it was waiting, in case somebody answered it
    else if (x.k === 'fizzle') say(`${nm} doesn’t work on the Folk it chose any more.`);
    else if (x.k === 'turn') { inSky = false; open({ i, turn: true }); }
    else if (x.k === 'sky') { inSky = true; const t = x.night ? 'Night falls. Everyone turns over.' : 'Day breaks. Everyone turns over.'; if (cur?.c || cur?.late) say(`<b>${t}</b>`); else open({ h: x.night ? 'Night falls' : 'Day breaks', sky: true }); }
    else if (x.k === 'raid') { cur = null; raid = { i, h: `${Cap(V(i, 'raid'))} ${list(x.js.map(N))}` }; } else if (x.k === 'blocks') { cur = null; raid = { i, h: `${Cap(V(i, 'block'))}` }; } // only told if something happens because of it
    else if (x.k === 'ring') open({ i, h: `${nm} goes off`, c: x.c });
    else if (x.k === 'battle') open({ i, h: `${Cap(V(i, 'raid'))} ${list(x.js.map(N))}`, lanes: x.lanes, names: x.lanes.map(l => l.a.c.name + (x.js.length > 1 ? ` at ${N(l.j)}` : '') + (l.b.length ? ` (blocked by ${l.b.map(b => b.c.name).join(' and ')})` : '')).join(', ') });
    else if (x.k === 'draw') { if (cur && !cur.turn) sum(x, n => `${Cap(V(i, 'draw'))} ${many(n, 'card')}.`); else if (cur) cur.drew = x.n; }
    else if (x.k === 'light') sum(x, n => `${Cap(V(i, 'light'))} ${many(n, 'lantern')}.`);
    else if (x.k === 'lose') sum(x, n => `<b>${Cap(V(i, 'lose'))} ${many(n, 'lantern')}.</b>`);
    else if (x.k === 'empty') say(`${Cap(V(i, 'have', 'has'))} no cards left to draw.`);
    else if (x.k === 'keep') open({ i, h: `${Cap(V(i, 'keep'))} ${cardsN(x.n)}`, quiet: true });
    else if (x.k === 'early') open({ i, h: `${Cap(V(i, 'start'))} with ${nm} in play`, quiet: true });
    else if (x.k === 'swap') open({ i, h: `${Cap(V(i, 'swap'))} for a new hand of ${WORD[x.n] || x.n}`, quiet: true });
    else if (x.k === 'drop') open({ i, h: `${Cap(V(i, 'discard'))} ${nm}`, quiet: true });
    else if (x.k === 'out') say(`<b>${Cap(V(i, 'are', 'is'))} out of the game!</b>`);
    else if (x.k === 'gone') { if (!cur?.lanes?.some(l => l.a.id === x.id || l.b.some(b => b.id === x.id))) x.c.token ? sum({ ...x, n: 1 }, n => `${Cap(own(i))} ${n > 1 ? `${WORD[n] || n} Little Moths are` : 'Little Moth is'} beaten.`) : say(`${Cap(own(i))} ${nm} is beaten.`); }
    else if (x.k === 'flip') { if (!inSky) say(`${Cap(own(i))} ${nm} ${x.z ? 'falls asleep' : 'wakes up'}.`); }
    else if (x.k === 'hour') { if (!cur?.turn) say(`${Cap(V(i, 'get'))} ${many(x.n, 'hour')} to spend.`); }
    else if (x.k === 'boost') say(`${Cap(own(i))} ${nm} gets ${x.n < 0 ? '−' + -x.n : '+' + x.n} Glow this turn.`); else if (x.k === 'ready') say(`${Cap(own(i))} Folk aren’t tired any more, and ${i === G.me ? 'you' : 'they'} can raid again.`); else if (x.k === 'tidy') say(`${Cap(own(i))} ${nm} is swept away.`); else if (x.k === 'boostAll') sum(x, n => `All ${own(i)} Folk get +${n} Glow this turn.`);
    else if (x.k === 'moth') sum(x, n => n === 1 ? 'A Little Moth arrives.' : `${n} Little Moths arrive.`); else if (x.k === 'rescue') say(`${Cap(V(i, 'take'))} back ${nm}.`);
    else if (x.k === 'grow') say(`${Cap(own(i))} ${nm} gets +${x.n} Glow for good.`); else if (x.k === 'growAll') sum(x, n => `All ${own(i)} Folk get +${n} Glow for good.`); else if (x.k === 'shrinkAll') sum(x, n => `All ${own(i)} Folk get −${n} Glow this turn.`);
    else if (x.k === 'ramp') sum({ ...x, n: 1 }, n => `${Cap(V(i, 'put'))} the top ${n > 1 ? `${WORD[n] || n} cards` : 'card'} of ${i === G.me ? 'your' : 'their'} deck down as ${n > 1 ? 'hours' : 'an hour'}.`); else if (x.k === 'snatch') say(`${Cap(V(i, 'discard'))} ${nm}.`);
    else if (x.k === 'fed') sum({ ...x, n: 1 }, n => `${Cap(V(i, 'lose'))} ${n > 1 ? `${WORD[n] || n} Little Moths` : 'a Little Moth'}.`); else if (x.k === 'tireAll') say(`All ${own(i)} Folk are tired until after their next turn.`);
    else if (x.k === 'hold') say(`<b>It stays day until ${own(i)} next turn.</b>`); else if (x.k === 'saved') say(`<b>${Cap(own(i))} ${nm} saves the last flame!</b>`);
    else if (x.k === 'rewind') say(`${x.n ? `${Cap(own(i))} Folk go back to ${i === G.me ? 'your' : 'their'} hand.` : ''}${x.moths ? ` ${Cap(own(i))} Little Moths are gone.` : ''}`.trim());
    else if (x.k === 'again') say(`<b>${Cap(V(i, 'get'))} another turn after this one!</b>`); else if (x.k === 'nap') say(`${Cap(own(i))} ${nm} ${x.r ? 'isn’t tired any more' : 'is tired'}.`); else if (x.k === 'tire') say(`${Cap(own(i))} ${nm} is tired until after their next turn.`); else if (x.k === 'bounce') say(`${nm} goes back to ${own(i)} hand.`);
  }
  return outp.filter(e => e.h || e.lines.length);
}
const as = (v, fn) => { const m = G.me; G.me = v; try { return fn(); } finally { G.me = m; } }; // the same story told to a different player
const plain = e => [e.h ? e.h + (e.names ? ' with ' + e.names : '') + '.' : '', ...e.lines].filter(Boolean).join(' ').replace(/<\/?b>/g, '');
function record(ev) { const v = G.mode === 'ai' ? 0 : -1; as(v, () => story(ev)).forEach(e => G.log.push(plain(e))); if (G.mode === 'pass') G.since.forEach((l, i) => i !== G.me && as(i, () => story(ev)).forEach(e => e.quiet || l.push(plain(e)))); }
/** Shows what has happened since the last time you were told. It stays until dismissed, with the board in view above it. */
async function flush(run) {
  if (!G) return; const f = G.feed; G.feed = []; if (G.s.chain) while (f.length && f.at(-1).c && G.s.chain.some(x => x.c.id === f.at(-1).c.id && x.i === f.at(-1).i)) G.feed.unshift(f.pop()); if (!f.length) return; /* a card you can still answer is shown in its own panel */ const real = f.filter(e => !e.quiet && !e.sky); if (!real.length) { if (f.some(e => e.quiet) && !G.lesson) { G.news = { short: f.filter(e => e.quiet).map(e => e.h + '.').join(' ') }; render(); await wait(900 + 700 * (f.length - 1)); if (run !== alive) return; G.news = null; } return; }
  await new Promise(done => { G.news = { f, ok: () => { if (!G || run !== alive) return done(); G.news = null; done(); } }; render(); if (S.auto && !G.lesson) { const cur = G.news; setTimeout(() => G?.news === cur && cur.ok(), 2500 + f.length * 1200); } });
}
function news() {
  $('.news')?.remove(); const n = G.news; if (!n) return; const d = document.createElement('div'); d.className = 'news' + (n.short ? ' short' : ''); d.setAttribute('role', 'status');
  if (n.short) d.innerHTML = `<p>${n.short}</p>`;
  else { const cs = n.f.filter(e => e.c), one = cs.length === 1 && !n.f.some(e => e.lanes) ? cs[0].c : null, nx = !G.s.over && G.s.cur === G.me && !G.s.raid && !G.s.chain && G.s.turn === G.me && n.f.some(e => !e.own) ? 'Now it’s your turn.' : '';
    d.innerHTML = `<div class="nbody ${one ? 'one' : ''}">${cs.length ? `<div class="ncards">${cs.map((e, k) => `<button data-n="${k}" aria-label="${esc(label(e.c))}">${card(e.c, { size: 'tb', moon: e.c.moon, night: G.s.night })}</button>`).join('')}</div>` : ''}<ul>${n.f.map(e => `<li>${e.h ? `<b class="hd">${e.h}.</b> ` : ''}${e.c && e.c.type !== 'folk' && e.c.type !== 'time' && !e.lines.length ? ruleHTML(e.c) : ''}${e.lanes ? lanes(e.lanes) : ''}${e.lines.join(' ')}</li>`).join('')}</ul></div><p class="meta">${nx}${cs.length ? ' Tap a card to read it.' : ''}</p><button class="go">OK</button>`;
    $$('[data-n]', d).forEach(b => b.onclick = e => { e.stopPropagation(); G.lesson || showCard(cs[b.dataset.n].c, { moon: cs[b.dataset.n].c.moon }); }); }
  $('.tray').append(d); if (n.ok) { const b = $('.go', d); b.onclick = e => { e.stopPropagation(); n.ok(); }; b.focus({ preventScroll: true }); }
}
/** Night falls: a moment to see everybody turn over. */
async function dusk(night, run) { const d = document.createElement('div'); d.className = 'dusk ' + (night ? 'nt' : 'dy'); d.innerHTML = `<div>${night ? icon.moon : icon.sun}<b>${night ? 'Night falls' : 'Day breaks'}</b></div>`; $('.game')?.append(d); await wait(1000); d.remove(); return run === alive; }

// ---------- playing ----------
async function did(run, my) { // after anything happens: tell the story
  const ev = G.s.ev; G.s.ev = []; record(ev); let es = story(ev); if (!my && es.length && es.every(e => e.late && e.i === G.me)) my = true; /* your own card, and nobody answered it */ const told = ev.some(x => x.k === 'happens' && x.i !== G.me || (x.k === 'play' || x.k === 'power') && x.n), sk = ev.find(x => x.k === 'sky'), fight = es.some(e => e.lanes);
  G.hit = ev.flatMap(x => x.k === 'battle' ? [...x.lanes.flatMap(l => [l.a.id, ...l.b.map(b => b.id)]), ...x.lost.map(j => 'h' + j)] : x.k === 'lose' ? ['h' + x.i] : x.tg ? [x.tg] : []); G.busy = true;
  if (my && !fight) { const t = es.filter(e => !e.sky && !(e.turn && e.i !== G.me)); G.note = t.flatMap(e => e.lines).join(' '); if (ev.some(x => x.k === 'turn' && x.i !== G.me)) G.note = ''; } else { G.note = ''; }
  if (es[0]?.late && G.feed.at(-1)?.c?.id === es[0].late && G.feed.at(-1).i === es[0].i) { G.feed.at(-1).lines.push(...es[0].lines); es = es.slice(1); } // the same card, now that it has happened
  if (G.s.turn === G.me && !ev.some(x => x.k === 'turn')) es.forEach(e => e.own = true); // it happened in the middle of your turn
  const mark = es.findIndex(e => e.turn && e.i === G.me); // what happens as your own turn starts goes in the line under the board
  if (!my || fight || told || ev.some(x => x.k === 'ring')) G.feed.push(...es.filter((e, k) => !(mark >= 0 && k >= mark) && (!my || e.lanes || e.lines.length || !e.quiet)).filter(e => !e.turn || e.lines.length)); if (mark >= 0) G.note = es.slice(mark).flatMap(e => e.lines).join(' ');
  render(); if (sk && !await dusk(sk.night, run)) return false; await wait(my ? 200 : G.mode === 'ai' ? 420 : 200); if (run !== alive) return false; G.hit = []; return true;
}
async function act(a) {
  const run = alive, q = now(), said = answering() && (a.k === 'play' || a.k === 'power'), other = a.k === 'power' && a.i !== undefined; G.sel = G.tgt = G.def = G.out = null; clearCoach(); if (q?.tap) G.lesson.i++;
  G.s.ev = []; for (const x of [].concat(a)) E.apply(G.s, x); const wait4 = G.s.raid && a.k === 'raid'; if (wait4) { G.busy = true; render(); await wait(300); if (run !== alive) return; G.carry = G.s.ev; } else if (!await did(run, !other)) return;
  if (said && !G.s.chain && !G.s.over) { await flush(run); if (run !== alive) return; } // you answered: see what came of it
  loop(run);
}
async function loop(run, fresh) {
  if (fresh && G.s.ev?.length) { const ev = G.s.ev; G.s.ev = []; record(ev); } G.s.ev ||= [];
  while (run === alive && G && !G.s.over) {
    const i = G.s.cur; if (G.mode === 'ai' && G.s.p[0].out) break;
    if (G.want && i !== G.me && E.powerOk(G.s, G.me)) { // you asked your Dreamer to step in on a rival's turn
      G.want = false; G.busy = true; render(); const a = await stepIn(G.me); if (run !== alive) return; if (!a) continue;
      G.s.ev = []; E.apply(G.s, a); if (!await did(run, false)) return; if (!G.s.chain) await flush(run); if (run !== alive) return; continue; }
    if (G.mode === 'pass') { await flush(run); if (run !== alive) return; if (i !== G.me || fresh) await cover(); if (run !== alive) return; G.busy = false; render(); store(); return; }
    if (i === G.me) { await flush(run); if (run !== alive) return; if (G.want && G.s.turn === G.me) { G.want = false; if (!G.s.raid && !G.s.chain && !G.s.drop && me().pw) G.sel = { k: 'power' }; } G.busy = false; if (G.lesson && !await talk(run)) return; if (run !== alive) return; G.busy = false; render(); store(); if (!G.lesson && !G.s.raid && !G.s.chain && !G.s.deal && !G.s.ahead && !S.tips.hold) { S.tips.hold = 1; save(); toast('Hold any card to read it up close.'); } return; }
    if (G.s.chain && !G.lesson) { const a = G.think(G.s); G.s.ev = []; E.apply(G.s, a); if (!G.s.ev.length && G.s.chain) continue; if (!await did(run, false)) return; continue; } // a rival who lets your card happen doesn't give away that they could have answered
    G.busy = true; if (G.lesson && !await talk(run)) return; G.busy = true; render(); store(); await wait(G.s.raid ? 250 : 350); if (run !== alive) return;
    const turn = G.s.turn, n = G.s.turns, a = scripted() || G.think(G.s); G.s.ev = []; E.apply(G.s, a); if (!await did(run, false)) return;
    if (G.s.turn !== turn || G.s.turns !== n || G.s.over) await flush(run); if (run !== alive) return; // one report for each rival's turn
  }
  if (run === alive && G) { await flush(run); if (run !== alive) return; G.busy = true; render(); saveGame(null); await wait(600); if (run === alive) finish(); }
}

// ---------- the lesson ----------
const now = () => G.lesson && L.STEPS[G.lesson.i];
const scripted = () => G.lesson?.script.length ? L.act(G.lesson.script.shift(), G.s) : null;
const stage = q => { const last = q.tap.length - 1; return reacting() || answering() ? G.def?.pick === undefined ? 0 : G.def.tg ? last : 1 : blocking() ? Object.keys(G.def?.b || {}).length ? last : 0 : !G.sel ? 0 : G.sel.k === 'raid' ? Math.min(going(), last) : last; };
const el4 = at => { const [k, ...z] = at.split(':'), v = z.join(':'); return k === '#card' ? $(`.hc[data-cid="${v}"]`) : k === '#sur' ? $(`[data-sid="${v}"]`) : k === '#tg' || k === '#block' ? $(`[data-${k === '#tg' ? 'tg' : 'bl'}="${me().team.find(f => f.c.id === v)?.id}"]`) : k === '#folk' ? $(`.folk[data-id="${G.s.p[+v[0]].team.find(f => f.c.id === v.slice(2))?.id}"]`) : k === '#home' ? $(`[data-home="${v}"]`) : k === '#seat' ? $(`[data-seat="${v}"]`) : k === '#hours' ? $(`[data-pile="${v}-time"]`) : $(at); };
// Works through the "talk" steps that are due. Returns false if the player left.
async function talk(run) {
  while (now() && !now().tap && (!now().mine || G.s.cur === 0)) { G.busy = !now().open; render(); G.busy = true; await new Promise(r => bubble(now(), now().say, el4(now().at), r)); if (run !== alive) return false; G.lesson.i++; G.busy = false; }
  if (!now()) {
    clearCoach(); G.lesson = null; G.s.c = { ...G.s.c, calm: false }; const first = !S.learned; S.learned = 1; if (first) S.coins += 50; save(); G.busy = true; render(); store();
    const v = await sheet(`<h2>You’ve got it</h2><p>Add an hour every turn, build up to bigger cards, and put out everyone’s lanterns. The last one still glowing wins.</p><p>Hold a finger on any card, anywhere, to read it up close.</p>${first ? `<p class="earn">${icon.coin} +50 coins</p>` : ''}<button class="go" data-v="on">Finish this game</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
    if (run !== alive) return false; G.busy = false; if (v === 'home') { const ex = G.exit; leave(); ex('home'); return false; }
  }
  return true;
}
function coach() { clearCoach(); const q = now(); if (!q?.tap || !mine()) return; const k = stage(q); bubble(q, q.say[k], el4(q.tap[k])); }
const clearCoach = () => $$('.spot,.coach').forEach(x => x.remove());
function bubble(q, text, el, next) {
  clearCoach(); const g = $('.game'); if (!g || !el) { next?.(); return; } el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const r = el.getBoundingClientRect(), over = el.matches('.hc') && el.nextElementSibling?.getBoundingClientRect(); if (over && over.left < r.right) r.width = over.left - r.left; // only the part you can see
  const s = document.createElement('div'), b = document.createElement('div'), up = r.top + r.height / 2 > innerHeight / 2, pad = 5;
  s.className = 'spot' + (next ? ' block' : ''); s.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  b.className = 'coach'; b.setAttribute('role', 'status'); b.innerHTML = `<h3>${q.t}</h3><p>${text}</p>${next ? '<button class="go">Next</button>' : ''}`; b.style[up ? 'bottom' : 'top'] = `${up ? innerHeight - r.top + 16 : r.bottom + 16}px`;
  g.append(s, b); if (next) { $('button', b).onclick = e => { e.stopPropagation(); clearCoach(); next(); }; $('button', b).focus({ preventScroll: true }); }
}
function lessonTap(e) { const q = now(); if (!q) return true; const t = q.tap && el4(q.tap[stage(q)]); return !!t && t.contains(e.target); } // only the highlighted thing responds
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); if (G?.lesson && !G.busy) coach(); }, 150); });

// ---------- between turns and at the end ----------
async function cover() {
  G.hide = true; G.busy = true; G.me = G.s.cur; G.note = ''; G.sel = G.tgt = G.def = G.out = null; const l = G.since[G.me], R = G.s.raid; G.since[G.me] = []; render(); store();
  await sheet(`<h2>${esc(G.names[G.me])}${G.s.chain ? ', will you answer that?' : R ? R.step === 'block' ? ', you’re being raided!' : ', anything to play?' : G.s.deal || G.s.ahead ? ', here’s your first hand' : '’s turn'}</h2>${l.length ? `<ul class="log">${l.slice(-6).map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<p>Pass the phone, then tap when you’re ready.</p><button class="go" data-v="ok">I’m ready</button>`, { cls: 'mid solid', dismiss: false }); if (G) G.hide = false;
}
async function finish() {
  const s = G.s, ai = G.mode === 'ai', order = s.p.map((q, i) => ({ i, L: q.L, k: q.out ? q.out - 1e6 : q.L })).sort((a, b) => b.k - a.k), w = s.over ? s.winner : -1, place = order.findIndex(o => o.i === 0); let coins = 0;
  if (ai) { const full = Math.round(LEVELS[G.level].coins * (1 + .25 * (s.p.length - 2)) / 5) * 5; coins = w === 0 ? full : place === 1 && s.p.length > 2 ? Math.max(LOSS_COINS, Math.round(full / 10) * 5) : LOSS_COINS; reward(coins, w === 0); }
  const happy = !ai || w === 0;
  const v = await sheet(`<div class="face">${art({ fam: happy ? 'lamp' : 'sleep', folk: true, art: happy ? 'moth #f2d06b #d98a3d crown' : 'moon #f6eec2 #c9b26b' }, !happy)}</div><h2>${ai && w === 0 ? 'You win!' : ai && w < 0 ? 'Your lanterns are out' : w < 0 ? 'Everyone’s lanterns are out' : `${esc(G.names[w])} wins!`}</h2><ol class="rank">${order.map(o => `<li><b style="color:${COLORS[o.i]}">${ai && o.i === 0 ? 'You' : esc(G.names[o.i])}</b><span>${s.p[o.i].out ? 'Out' : `${o.L} ${icon.lantern}`}</span></li>`).join('')}</ol>${coins ? `<p class="earn">${icon.coin} +${coins} coins</p>` : ''}<button class="go" data-v="again">Play again</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
  const ex = G.exit; leave(); ex(v);
}
async function menu() {
  if (G.lesson) { if (await sheet(`<h2>Leave the lesson?</h2><p>You can start it again from the home screen.</p><button class="go" data-v="n">Keep learning</button><button class="ghost" data-v="y">Leave</button>`, { cls: 'mid' }) === 'y') { const ex = G.exit; leave(); ex('home'); } return; }
  const v = await sheet(`<h2>Game menu</h2><button data-v="rules">How to play</button><button data-v="log">What happened so far</button>${G.mode === 'ai' ? `<button data-v="auto">Rivals’ moves: ${S.auto ? 'move on by themselves' : 'wait for my tap'}</button>` : ''}<button data-v="save">Save and go home</button><button data-v="quit">Give up this game</button><button class="ghost" data-v="x">Back to the game</button>`, { cls: 'mid' });
  if (!G) return; const ex = G.exit;
  if (v === 'auto') { S.auto = !S.auto; save(); toast(S.auto ? 'Rivals’ moves will show for a few seconds.' : 'Rivals’ moves will wait for your tap.'); }
  if (v === 'log') sheet(`<h2>So far</h2><ol class="log">${G.log.slice().reverse().map(x => `<li>${x}</li>`).join('') || '<li>Nothing yet.</li>'}</ol><button class="ghost" data-v="x">Close</button>`);
  if (v === 'rules') ex('rules-sheet'); if (v === 'save') { leave(); ex('home'); }
  if (v === 'quit' && await sheet(`<h2>Give up?</h2><p>This game won’t count and you won’t earn coins.</p><button class="go" data-v="y">Give up</button><button class="ghost" data-v="n">Keep playing</button>`, { cls: 'mid' }) === 'y') { saveGame(null); leave(); ex('home'); }
}
